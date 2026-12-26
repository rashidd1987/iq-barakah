from fastapi import FastAPI, HTTPException, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, EmailStr, Field, StrictInt
from datetime import datetime, timedelta
from typing import Annotated, Optional, List, Dict, Any, Literal, Tuple
from collections import defaultdict
from pathlib import Path
import jwt, bcrypt, os, asyncpg, time, secrets, json, hashlib, hmac, asyncio, smtplib, ssl
from email.message import EmailMessage
from urllib.parse import parse_qsl
from urllib.error import HTTPError, URLError
from urllib.request import Request as UrlRequest, urlopen
import base64
import uuid

# Reused as-is from the bot (self-contained: only imports `anthropic`, no aiogram/DB
# deps) so the muhasaba AI reflection is identical whether answered in the bot or here.
from bot_v2.services.jarwas import ask_jarwas_muhasaba, setup_jarwas
from bot_v2.services.program import get_tariff_view
from iqb_shared.forum_access import ACCESS_SQL, START_CREDITS_SQL, start_position
setup_jarwas(os.environ.get('ANTHROPIC_API_KEY', ''))

SECRET = os.environ.get('JWT_SECRET', 'change-me-in-production')
DATABASE_URL = os.environ.get('DATABASE_URL', '')
ALGORITHM = 'HS256'
TOKEN_EXPIRE_DAYS = 30

app = FastAPI(title='IQ Barakah PWA API')
app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_methods=['*'],
    allow_headers=['*'],
)

# ── Rate limiting ─────────────────────────────────────────────────────────────
_rate_store: Dict[str, List[float]] = defaultdict(list)
RATE_LIMITS = {
    '/auth/login': (10, 60),     # 10 req / 60s
    '/auth/register': (5, 60),   # 5 req / 60s
    '/auth/email/request': (5, 300),
    '/auth/email/verify': (10, 300),
    '/mobile/account': (5, 3600),  # destructive action: 5 attempts / hour
    '/mobile/payments': (10, 60),
    'default': (120, 60),        # 120 req / 60s
}

@app.middleware('http')
async def rate_limit_middleware(request: Request, call_next):
    ip = request.client.host if request.client else 'unknown'
    path = request.url.path
    limit, window = RATE_LIMITS.get(path, RATE_LIMITS['default'])
    key = f'{ip}:{path}'
    now = time.time()
    hits = _rate_store[key]
    _rate_store[key] = [t for t in hits if now - t < window]
    if len(_rate_store[key]) >= limit:
        return JSONResponse({'detail': 'Too many requests'}, status_code=429)
    _rate_store[key].append(now)
    return await call_next(request)

security = HTTPBearer()
optional_security = HTTPBearer(auto_error=False)
db_pool: asyncpg.Pool = None

async def _init_connection(conn: asyncpg.Connection):
    # Without this, asyncpg hands back/expects raw JSON text for json/jsonb columns
    # instead of Python dicts — every JSONB read/write in this file relies on the codec.
    await conn.set_type_codec(
        'jsonb', encoder=json.dumps, decoder=json.loads, schema='pg_catalog'
    )
    await conn.set_type_codec(
        'json', encoder=json.dumps, decoder=json.loads, schema='pg_catalog'
    )

@app.on_event('startup')
async def startup():
    global db_pool
    if DATABASE_URL:
        try:
            db_pool = await asyncpg.create_pool(DATABASE_URL.replace('+asyncpg', ''), init=_init_connection)
            print('DB connected OK')
            await _run_migrations()
        except Exception as e:
            print(f'DB connection failed: {e} — running without DB')

async def _run_migrations():
    stmts = [
        '''CREATE TABLE IF NOT EXISTS pwa_users (
            id SERIAL PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            tg_id BIGINT UNIQUE,
            created_at TIMESTAMP NOT NULL DEFAULT NOW()
        )''',
        '''CREATE TABLE IF NOT EXISTS pwa_tracker (
            id SERIAL PRIMARY KEY,
            user_id INT NOT NULL REFERENCES pwa_users(id) ON DELETE CASCADE,
            date DATE NOT NULL,
            data JSONB NOT NULL DEFAULT '{}',
            updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
            UNIQUE(user_id, date)
        )''',
        '''CREATE TABLE IF NOT EXISTS pwa_wheel (
            id SERIAL PRIMARY KEY,
            user_id INT NOT NULL REFERENCES pwa_users(id) ON DELETE CASCADE,
            scores JSONB NOT NULL DEFAULT '{}',
            created_at TIMESTAMP NOT NULL DEFAULT NOW()
        )''',
        '''CREATE TABLE IF NOT EXISTS pwa_ship (
            id SERIAL PRIMARY KEY,
            user_id INT NOT NULL REFERENCES pwa_users(id) ON DELETE CASCADE,
            type TEXT NOT NULL,
            scores JSONB NOT NULL DEFAULT '{}',
            avg FLOAT NOT NULL DEFAULT 0,
            created_at TIMESTAMP NOT NULL DEFAULT NOW()
        )''',
        '''CREATE TABLE IF NOT EXISTS pwa_analytics (
            id BIGSERIAL PRIMARY KEY,
            uid TEXT NOT NULL,
            event TEXT NOT NULL,
            screen TEXT,
            ts TIMESTAMP NOT NULL DEFAULT NOW()
        )''',
        'CREATE INDEX IF NOT EXISTS idx_pwa_tracker_user_date ON pwa_tracker(user_id, date)',
        'CREATE INDEX IF NOT EXISTS idx_pwa_wheel_user ON pwa_wheel(user_id)',
        'CREATE INDEX IF NOT EXISTS idx_pwa_ship_user ON pwa_ship(user_id)',
        'CREATE INDEX IF NOT EXISTS idx_pwa_analytics_uid ON pwa_analytics(uid)',
        '''CREATE TABLE IF NOT EXISTS pwa_tg_sessions (
            session_id TEXT PRIMARY KEY,
            tg_id BIGINT,
            tg_name TEXT,
            confirmed BOOLEAN NOT NULL DEFAULT FALSE,
            created_at TIMESTAMP NOT NULL DEFAULT NOW()
        )''',
        '''CREATE TABLE IF NOT EXISTS pwa_email_otp_challenges (
            challenge_id TEXT PRIMARY KEY,
            email TEXT NOT NULL,
            pending_name TEXT,
            target_user_id INT REFERENCES pwa_users(id) ON DELETE CASCADE,
            client_scope TEXT NOT NULL DEFAULT 'pwa',
            code_hash TEXT NOT NULL,
            attempts SMALLINT NOT NULL DEFAULT 0,
            expires_at TIMESTAMP NOT NULL,
            consumed_at TIMESTAMP,
            created_at TIMESTAMP NOT NULL DEFAULT NOW()
        )''',
        "ALTER TABLE pwa_email_otp_challenges ADD COLUMN IF NOT EXISTS client_scope TEXT NOT NULL DEFAULT 'pwa'",
        'CREATE INDEX IF NOT EXISTS idx_pwa_email_otp_email ON pwa_email_otp_challenges(email, created_at DESC)',
        # Mobile app push tokens. Keyed by bot_v2 users.id (tg_id) — not pwa_users — since
        # the mobile app reads/writes bot_v2's real program tables directly (see /mobile/*).
        '''CREATE TABLE IF NOT EXISTS push_tokens (
            user_id BIGINT PRIMARY KEY,
            expo_token TEXT NOT NULL,
            platform TEXT NOT NULL,
            updated_at TIMESTAMP NOT NULL DEFAULT NOW()
        )''',
        '''CREATE TABLE IF NOT EXISTS mobile_theme (
            user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            palette TEXT NOT NULL CHECK (palette IN ('classic', 'feminine')),
            mode TEXT NOT NULL CHECK (mode IN ('light', 'dark', 'system')),
            revision BIGINT NOT NULL DEFAULT 1 CHECK (revision > 0)
        )''',
        '''CREATE TABLE IF NOT EXISTS mobile_habits (
            user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            habit_id VARCHAR(40) NOT NULL,
            label VARCHAR(60),
            active BOOLEAN NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            PRIMARY KEY (user_id, habit_id)
        )''',
        # A private daily reflection is independent of tracker marks and course credits.
        '''CREATE TABLE IF NOT EXISTS mobile_practice (
            user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            date DATE NOT NULL,
            step SMALLINT NOT NULL CHECK (step BETWEEN 1 AND 30),
            skill TEXT NOT NULL CHECK (skill IN ('I', 'II', 'III')),
            variant SMALLINT NOT NULL CHECK (variant IN (0, 1)),
            status TEXT NOT NULL CHECK (status IN ('stuck', 'continuing', 'done')),
            reason SMALLINT CHECK (reason IN (0, 1)),
            answer VARCHAR(300) NOT NULL,
            obstacle VARCHAR(300) NOT NULL,
            next VARCHAR(300) NOT NULL,
            revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            PRIMARY KEY (user_id, date, step, skill)
        )''',
    ]
    async with db_pool.acquire() as conn:
        for stmt in stmts:
            try:
                await conn.execute(stmt)
            except Exception as e:
                print(f'Migration note: {e}')
    print('Migration OK')

# ── Models ────────────────────────────────────────────────────────────────────

class LoginReq(BaseModel):
    email: str
    password: str

class RegisterReq(BaseModel):
    name: str
    email: str
    password: str

class EmailOtpRequestReq(BaseModel):
    email: EmailStr
    name: Optional[str] = None
    client_scope: Literal['pwa', 'mobile'] = 'pwa'

class EmailOtpVerifyReq(BaseModel):
    challenge_id: str
    code: str

class TrackerReq(BaseModel):
    date: str
    data: dict

class WheelReq(BaseModel):
    scores: dict

class ShipReq(BaseModel):
    type: str  # biz | per
    scores: dict
    avg: float

class MobileProfileUpdateReq(BaseModel):
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None

class MobileAccountDeleteReq(BaseModel):
    confirmation: str

class MobileDiagnosticResultReq(BaseModel):
    scores: List[int]

class MobilePaymentCreateReq(BaseModel):
    tariff_id: Literal['vakt', 's1_month']

# ── Auth helpers ──────────────────────────────────────────────────────────────

def make_token(user_id: int, email: str) -> str:
    payload = {
        'sub': str(user_id),
        'email': email,
        'exp': datetime.utcnow() + timedelta(days=TOKEN_EXPIRE_DAYS)
    }
    return jwt.encode(payload, SECRET, algorithm=ALGORITHM)

def verify_token(creds: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(creds.credentials, SECRET, algorithms=[ALGORITHM])
        return int(payload['sub'])
    except Exception:
        raise HTTPException(status_code=401, detail='Токен недействителен')

def verify_optional_identity(
    creds: Optional[HTTPAuthorizationCredentials] = Depends(optional_security),
) -> Optional[Tuple[str, int]]:
    if creds is None:
        return None
    try:
        payload = jwt.decode(creds.credentials, SECRET, algorithms=[ALGORITHM])
        if payload.get('scope') == 'mobile':
            return ('mobile', int(payload['tg_id']))
        return ('pwa', int(payload['sub']))
    except Exception:
        raise HTTPException(status_code=401, detail='Токен недействителен')

def _make_mobile_token(tg_id: int) -> str:
    payload = {
        'tg_id': tg_id,
        'scope': 'mobile',
        'exp': datetime.utcnow() + timedelta(days=TOKEN_EXPIRE_DAYS),
    }
    return jwt.encode(payload, SECRET, algorithm=ALGORITHM)

def _normalise_email(value: str) -> str:
    return value.strip().lower()

def _otp_secret() -> bytes:
    value = os.environ.get('EMAIL_OTP_SECRET', '')
    if len(value) < 32:
        raise HTTPException(503, 'Вход по email временно недоступен')
    return value.encode()

def _hash_email_otp(challenge_id: str, email: str, code: str) -> str:
    payload = f'{challenge_id}:{email}:{code}'.encode()
    return hmac.new(_otp_secret(), payload, hashlib.sha256).hexdigest()

def _send_email_otp_sync(recipient: str, code: str) -> None:
    host = os.environ.get('EMAIL_SMTP_HOST', '').strip()
    username = os.environ.get('EMAIL_SMTP_USER', '').strip()
    password = os.environ.get('EMAIL_SMTP_PASSWORD', '')
    sender = os.environ.get('EMAIL_FROM', username).strip()
    if not host or not sender:
        raise RuntimeError('email delivery is not configured')
    try:
        port = int(os.environ.get('EMAIL_SMTP_PORT', '465'))
    except ValueError as exc:
        raise RuntimeError('invalid email SMTP port') from exc

    message = EmailMessage()
    message['Subject'] = 'Код входа в IQ Barakah'
    message['From'] = sender
    message['To'] = recipient
    message.set_content(
        f'Код входа в IQ Barakah: {code}\n\n'
        'Код действует 10 минут. Если вы не запрашивали вход, проигнорируйте письмо.'
    )
    context = ssl.create_default_context()
    with smtplib.SMTP_SSL(host, port, context=context, timeout=15) as smtp:
        if username and password:
            smtp.login(username, password)
        smtp.send_message(message)

async def _deliver_email_otp(recipient: str, code: str) -> None:
    await asyncio.to_thread(_send_email_otp_sync, recipient, code)

# ── Routes ────────────────────────────────────────────────────────────────────

@app.post('/auth/register')
async def register(req: RegisterReq):
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    hashed = bcrypt.hashpw(req.password.encode(), bcrypt.gensalt()).decode()
    async with db_pool.acquire() as conn:
        existing = await conn.fetchrow('SELECT id FROM pwa_users WHERE email=$1', req.email.lower())
        if existing:
            raise HTTPException(400, 'Email уже зарегистрирован')
        row = await conn.fetchrow(
            'INSERT INTO pwa_users (name, email, password_hash, created_at) VALUES ($1,$2,$3,$4) RETURNING id',
            req.name, req.email.lower(), hashed, datetime.utcnow()
        )
    token = make_token(row['id'], req.email)
    return {'access_token': token, 'token_type': 'bearer'}

@app.post('/auth/login')
async def login(req: LoginReq):
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        user = await conn.fetchrow('SELECT id, password_hash FROM pwa_users WHERE email=$1', req.email.lower())
    if not user or not bcrypt.checkpw(req.password.encode(), user['password_hash'].encode()):
        raise HTTPException(401, 'Неверный email или пароль')
    return {'access_token': make_token(user['id'], req.email), 'token_type': 'bearer'}

@app.post('/auth/email/request', status_code=202)
async def request_email_otp(
    req: EmailOtpRequestReq,
    current_identity: Optional[Tuple[str, int]] = Depends(verify_optional_identity),
):
    """Request passwordless login or link a verified email to the current account."""
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')

    email = _normalise_email(str(req.email))
    name = (req.name or '').strip()[:256] or None
    challenge_id = secrets.token_urlsafe(24)
    code = f'{secrets.randbelow(1_000_000):06d}'
    code_hash = _hash_email_otp(challenge_id, email, code)
    expires_at = datetime.utcnow() + timedelta(minutes=10)

    async with db_pool.acquire() as conn:
        async with conn.transaction():
            current_user_id = None
            if current_identity is not None:
                identity_scope, identity_id = current_identity
                if identity_scope == 'mobile':
                    owner = await conn.fetchrow(
                        'SELECT id FROM pwa_users WHERE tg_id=$1', identity_id
                    )
                    if not owner:
                        telegram_user = await conn.fetchrow(
                            'SELECT name FROM users WHERE id=$1', identity_id
                        )
                        if not telegram_user:
                            raise HTTPException(401, 'Аккаунт не найден')
                        placeholder = f'tg_{identity_id}@iq-barakah.ru'
                        owner = await conn.fetchrow(
                            '''INSERT INTO pwa_users (name, email, password_hash, tg_id, created_at)
                               VALUES ($1,$2,$3,$4,$5) RETURNING id''',
                            telegram_user['name'], placeholder, '', identity_id, datetime.utcnow(),
                        )
                    current_user_id = owner['id']
                else:
                    current_user_id = identity_id
                owner = await conn.fetchrow('SELECT id FROM pwa_users WHERE id=$1', current_user_id)
                if not owner:
                    raise HTTPException(401, 'Аккаунт не найден')
                conflict = await conn.fetchrow(
                    'SELECT id FROM pwa_users WHERE email=$1 AND id<>$2', email, current_user_id
                )
                if conflict:
                    raise HTTPException(409, 'Этот email уже связан с другим аккаунтом')
            await conn.execute(
                '''UPDATE pwa_email_otp_challenges SET consumed_at=NOW()
                   WHERE email=$1 AND consumed_at IS NULL''',
                email,
            )
            await conn.execute(
                '''INSERT INTO pwa_email_otp_challenges
                   (challenge_id, email, pending_name, target_user_id, client_scope, code_hash, expires_at)
                   VALUES ($1,$2,$3,$4,$5,$6,$7)''',
                challenge_id, email, name, current_user_id, req.client_scope, code_hash, expires_at,
            )

    try:
        await _deliver_email_otp(email, code)
    except Exception as exc:
        print(f'Email OTP delivery failed: {type(exc).__name__}', flush=True)
        async with db_pool.acquire() as conn:
            await conn.execute(
                'UPDATE pwa_email_otp_challenges SET consumed_at=NOW() WHERE challenge_id=$1',
                challenge_id,
            )
        raise HTTPException(503, 'Не удалось отправить код. Попробуйте позже.')
    return {'challenge_id': challenge_id, 'expires_in': 600}

@app.post('/auth/email/verify')
async def verify_email_otp(req: EmailOtpVerifyReq):
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    challenge_id = req.challenge_id.strip()
    code = req.code.strip()
    if not challenge_id or len(code) != 6 or not code.isdigit():
        raise HTTPException(400, 'Введите шестизначный код')

    failure: Optional[HTTPException] = None
    authenticated_user = None
    async with db_pool.acquire() as conn:
        async with conn.transaction():
            row = await conn.fetchrow(
                '''SELECT challenge_id, email, pending_name, target_user_id, client_scope, code_hash,
                          attempts, expires_at, consumed_at
                   FROM pwa_email_otp_challenges
                   WHERE challenge_id=$1 FOR UPDATE''',
                challenge_id,
            )
            now = datetime.utcnow()
            if not row or row['consumed_at'] is not None:
                failure = HTTPException(400, 'Код недействителен или уже использован')
            elif row['expires_at'] <= now:
                await conn.execute(
                    'UPDATE pwa_email_otp_challenges SET consumed_at=$2 WHERE challenge_id=$1',
                    challenge_id, now,
                )
                failure = HTTPException(400, 'Срок действия кода истёк')
            elif row['attempts'] >= 5:
                await conn.execute(
                    'UPDATE pwa_email_otp_challenges SET consumed_at=$2 WHERE challenge_id=$1',
                    challenge_id, now,
                )
                failure = HTTPException(429, 'Слишком много попыток. Запросите новый код.')
            elif not hmac.compare_digest(
                row['code_hash'], _hash_email_otp(challenge_id, row['email'], code)
            ):
                attempts = row['attempts'] + 1
                await conn.execute(
                    '''UPDATE pwa_email_otp_challenges
                       SET attempts=$2, consumed_at=CASE WHEN $2>=5 THEN $3 ELSE consumed_at END
                       WHERE challenge_id=$1''',
                    challenge_id, attempts, now,
                )
                failure = HTTPException(400, 'Неверный код')
            else:
                if row['target_user_id'] is not None:
                    authenticated_user = await conn.fetchrow(
                        '''UPDATE pwa_users SET email=$1 WHERE id=$2
                           RETURNING id, email, name, tg_id''',
                        row['email'], row['target_user_id'],
                    )
                else:
                    authenticated_user = await conn.fetchrow(
                        'SELECT id, email, name, tg_id FROM pwa_users WHERE email=$1',
                        row['email'],
                    )
                    if not authenticated_user:
                        authenticated_user = await conn.fetchrow(
                            '''INSERT INTO pwa_users (name, email, password_hash, created_at)
                               VALUES ($1,$2,$3,$4) RETURNING id, email, name, tg_id''',
                            row['pending_name'] or 'Участник', row['email'], '', now,
                        )
                if not authenticated_user:
                    failure = HTTPException(401, 'Аккаунт не найден')
                else:
                    await conn.execute(
                        'UPDATE pwa_email_otp_challenges SET consumed_at=$2 WHERE challenge_id=$1',
                        challenge_id, now,
                    )

    if failure is not None:
        raise failure
    if row['client_scope'] == 'mobile':
        if authenticated_user['tg_id'] is None:
            raise HTTPException(403, 'Сначала привяжите Telegram к аккаунту')
        async with db_pool.acquire() as conn:
            participant = await conn.fetchrow(
                'SELECT id FROM participants WHERE user_id=$1', authenticated_user['tg_id']
            )
        if not participant:
            raise HTTPException(403, 'Доступ к программе ещё не активирован куратором')
        access_token = _make_mobile_token(authenticated_user['tg_id'])
    else:
        access_token = make_token(authenticated_user['id'], authenticated_user['email'])
    return {
        'access_token': access_token,
        'token_type': 'bearer',
        'user': {
            'id': authenticated_user['id'],
            'name': authenticated_user['name'],
            'email': authenticated_user['email'],
            'telegram_linked': authenticated_user['tg_id'] is not None,
        },
    }

@app.get('/me')
async def me(user_id: int = Depends(verify_token)):
    if not db_pool:
        return {'id': user_id, 'name': 'Пользователь'}
    async with db_pool.acquire() as conn:
        user = await conn.fetchrow('SELECT id, name, email, created_at FROM pwa_users WHERE id=$1', user_id)
    if not user:
        raise HTTPException(404, 'Пользователь не найден')
    return dict(user)

@app.get('/progress')
async def progress(user_id: int = Depends(verify_token)):
    if not db_pool:
        return {'participant': None, 'tracker': {}, 'wheel': {}, 'ship': []}
    async with db_pool.acquire() as conn:
        user = await conn.fetchrow('SELECT tg_id FROM pwa_users WHERE id=$1', user_id)
        participant = None
        if user and user['tg_id']:
            participant = await _current_program(conn, user['tg_id'])
            if participant and not participant['is_active']:
                participant = None
        tracker = await conn.fetch('SELECT date, data FROM pwa_tracker WHERE user_id=$1 ORDER BY date DESC LIMIT 30', user_id)
        wheel   = await conn.fetchrow('SELECT scores FROM pwa_wheel WHERE user_id=$1 ORDER BY created_at DESC LIMIT 1', user_id)
        ship    = await conn.fetch('SELECT type, scores, avg, created_at FROM pwa_ship WHERE user_id=$1 ORDER BY created_at DESC LIMIT 2', user_id)
    participant_data = None
    if participant:
        participant_data = {
            'level': participant['level'],
            'week': participant['week'],
            'global_week': LEVEL_OFFSET.get(participant['level'], 0) + participant['week'],
            'vakt_level': participant['vakt_level'] or 'I',
        }
    return {
        'participant': participant_data,
        'tracker': {r['date']: r['data'] for r in tracker},
        'wheel':   dict(wheel['scores']) if wheel else {},
        'ship':    [dict(r) for r in ship],
    }

@app.post('/tracker')
async def save_tracker(req: TrackerReq, user_id: int = Depends(verify_token)):
    if not db_pool:
        return {'ok': True}
    async with db_pool.acquire() as conn:
        await conn.execute(
            '''INSERT INTO pwa_tracker (user_id, date, data, updated_at)
               VALUES ($1,$2,$3,$4)
               ON CONFLICT (user_id, date) DO UPDATE SET data=$3, updated_at=$4''',
            user_id, req.date, req.data, datetime.utcnow()
        )
    return {'ok': True}

@app.post('/wheel')
async def save_wheel(req: WheelReq, user_id: int = Depends(verify_token)):
    if not db_pool:
        return {'ok': True}
    async with db_pool.acquire() as conn:
        await conn.execute(
            'INSERT INTO pwa_wheel (user_id, scores, created_at) VALUES ($1,$2,$3)',
            user_id, req.scores, datetime.utcnow()
        )
    return {'ok': True}

@app.post('/ship')
async def save_ship(req: ShipReq, user_id: int = Depends(verify_token)):
    if not db_pool:
        return {'ok': True}
    async with db_pool.acquire() as conn:
        await conn.execute(
            'INSERT INTO pwa_ship (user_id, type, scores, avg, created_at) VALUES ($1,$2,$3,$4,$5)',
            user_id, req.type, req.scores, req.avg, datetime.utcnow()
        )
    return {'ok': True}

@app.delete('/me')
async def delete_account(user_id: int = Depends(verify_token)):
    if not db_pool:
        return {'ok': True}
    async with db_pool.acquire() as conn:
        await conn.execute('DELETE FROM pwa_tracker WHERE user_id=$1', user_id)
        await conn.execute('DELETE FROM pwa_wheel WHERE user_id=$1', user_id)
        await conn.execute('DELETE FROM pwa_ship WHERE user_id=$1', user_id)
        await conn.execute('DELETE FROM pwa_analytics WHERE uid IN (SELECT $1::text)', str(user_id))
        await conn.execute('DELETE FROM pwa_users WHERE id=$1', user_id)
    return {'ok': True}

@app.get('/run-migrate')
async def run_migrate():
    if not db_pool:
        return {'error': 'no db pool'}
    await _run_migrations()
    return {'ok': True}

@app.get('/health')
async def health():
    db_ok = db_pool is not None
    db_url_set = bool(DATABASE_URL)
    return {'status': 'ok', 'db_connected': db_ok, 'db_url_set': db_url_set}

# ── Telegram Login ────────────────────────────────────────────────────────────

BOT_SECRET = os.environ.get('BOT_SECRET', 'pwa-internal-secret')

@app.post('/auth/tg-init')
async def tg_init():
    """PWA вызывает при нажатии кнопки. Возвращает session_id для polling."""
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    session_id = secrets.token_urlsafe(16)
    async with db_pool.acquire() as conn:
        await conn.execute(
            'INSERT INTO pwa_tg_sessions (session_id, created_at) VALUES ($1, $2)',
            session_id, datetime.utcnow()
        )
    return {'session_id': session_id}

@app.get('/auth/tg-check')
async def tg_check(session_id: str):
    """PWA поллит каждые 2 сек. Возвращает токен когда пользователь подтвердил в боте."""
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        row = await conn.fetchrow(
            'SELECT tg_id, tg_name, confirmed, created_at FROM pwa_tg_sessions WHERE session_id=$1',
            session_id
        )
    if not row:
        raise HTTPException(404, 'Сессия не найдена')
    # Истекла через 10 минут
    if (datetime.utcnow() - row['created_at']).total_seconds() > 600:
        raise HTTPException(410, 'Сессия истекла')
    if not row['confirmed']:
        return {'status': 'pending'}
    # Найти или создать pwa_user по tg_id
    async with db_pool.acquire() as conn:
        user = await conn.fetchrow('SELECT id, email FROM pwa_users WHERE tg_id=$1', row['tg_id'])
        if not user:
            # Автосоздание аккаунта
            email = f"tg_{row['tg_id']}@iq-barakah.ru"
            user = await conn.fetchrow(
                '''INSERT INTO pwa_users (name, email, password_hash, tg_id, created_at)
                   VALUES ($1,$2,$3,$4,$5) RETURNING id, email''',
                row['tg_name'] or 'Участник', email, '', row['tg_id'], datetime.utcnow()
            )
    token = make_token(user['id'], user['email'])
    return {'status': 'ok', 'access_token': token, 'token_type': 'bearer'}

class TgConfirmReq(BaseModel):
    session_id: str
    tg_id: int
    tg_name: str
    secret: str

@app.post('/auth/tg-confirm')
async def tg_confirm(req: TgConfirmReq):
    """Бот вызывает этот эндпоинт когда пользователь нажал «Подтвердить» в Telegram."""
    if req.secret != BOT_SECRET:
        raise HTTPException(403, 'Forbidden')
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        # Only a live request can be confirmed. A repeat by the same account
        # is harmless, but another account cannot replace the first one.
        row = await conn.fetchrow(
            '''UPDATE pwa_tg_sessions
               SET tg_id=$1, tg_name=$2, confirmed=TRUE
               WHERE session_id=$3 AND created_at >= $4
                 AND (confirmed=FALSE OR tg_id=$1)
               RETURNING EXISTS(SELECT 1 FROM participants WHERE user_id=$1) AS enrolled''',
            req.tg_id, req.tg_name, req.session_id, datetime.utcnow() - timedelta(minutes=10),
        )
    if not row:
        raise HTTPException(410, 'Ссылка входа недействительна или устарела')
    return {'ok': True, 'awaiting_activation': not row['enrolled']}


@app.get('/debug/db')
async def debug_db():
    if not db_pool:
        return {'db': 'not connected', 'url_set': bool(DATABASE_URL), 'url_prefix': DATABASE_URL[:40] if DATABASE_URL else None}
    try:
        async with db_pool.acquire() as conn:
            tables = await conn.fetch("SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'pwa_%'")
            return {'db': 'connected', 'pwa_tables': [r['tablename'] for r in tables]}
    except Exception as e:
        return {'db': 'error', 'error': str(e)}

# ── Analytics ─────────────────────────────────────────────────────────────────

class AnalyticsEvent(BaseModel):
    e: str
    uid: str
    ts: int
    screen: Optional[str] = None

class AnalyticsBatch(BaseModel):
    events: List[AnalyticsEvent]

@app.post('/analytics')
async def analytics(batch: AnalyticsBatch):
    if not db_pool:
        return {'ok': True}
    async with db_pool.acquire() as conn:
        for ev in batch.events[:50]:  # cap per batch
            try:
                await conn.execute(
                    'INSERT INTO pwa_analytics (uid, event, screen, ts) VALUES ($1,$2,$3,to_timestamp($4/1000.0))',
                    ev.uid, ev.e[:64], ev.screen, ev.ts
                )
            except Exception:
                pass  # never fail the client
    return {'ok': True}

# ── Mobile app API ────────────────────────────────────────────────────────────
# Unlike the PWA endpoints above (which read/write the isolated pwa_* tables),
# the mobile app reads/writes bot_v2's real program tables directly (users,
# participants, tracker_records, week_acks) keyed by Telegram id — so a
# student's progress is visible to curators (CRM) and to the bot's own jobs,
# not stranded in a shadow table. See ACTIVE/pwa_api's plan doc for context.

LEVEL_WEEKS = {'А': 6, 'Б': 8, 'В': 8, 'Г': 8}

from iqb_shared.tracker import BUCKETS, project_tracker, count_task_marks
from iqb_shared.quiz import quiz_passed
from iqb_shared.start_offer import START_OFFER_SQL

CONTENT_DIR = Path(__file__).parent / 'content'
_content_cache: Dict[str, dict] = {}

def _load_lesson_content(level: str, week: int) -> Optional[dict]:
    key = f'{level}_{week}'
    if key in _content_cache:
        return _content_cache[key]
    path = CONTENT_DIR / f'{level}.json'
    if not path.exists():
        return None
    try:
        weeks = json.loads(path.read_text(encoding='utf-8'))
    except Exception:
        return None
    if not (1 <= week <= len(weeks)):
        return None
    lesson = weeks[week - 1]
    _content_cache[key] = lesson
    return lesson

_quiz_cache: Dict[str, dict] = {}

def _load_quiz(level: str, week: int) -> Optional[dict]:
    key = f'{level}_{week}'
    if key in _quiz_cache:
        return _quiz_cache[key]
    path = CONTENT_DIR / f'quiz_{level}.json'
    if not path.exists():
        return None
    try:
        weeks = json.loads(path.read_text(encoding='utf-8'))
    except Exception:
        return None
    if not (1 <= week <= len(weeks)):
        return None
    quiz = weeks[week - 1]
    _quiz_cache[key] = quiz
    return quiz

def make_mobile_token(tg_id: int) -> str:
    return _make_mobile_token(tg_id)

def verify_mobile_token(creds: HTTPAuthorizationCredentials = Depends(security)) -> int:
    try:
        payload = jwt.decode(creds.credentials, SECRET, algorithms=[ALGORITHM])
        if payload.get('scope') != 'mobile':
            raise ValueError('wrong token scope')
        return int(payload['tg_id'])
    except Exception:
        raise HTTPException(status_code=401, detail='Токен недействителен')

@app.post('/mobile/auth/tg-init')
async def mobile_tg_init():
    """Мобильное приложение вызывает при нажатии «Войти через Telegram». Переиспользует
    ту же таблицу сессий и тот же bot-side колбэк (POST /auth/tg-confirm), что и PWA."""
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    session_id = secrets.token_urlsafe(16)
    async with db_pool.acquire() as conn:
        await conn.execute(
            'INSERT INTO pwa_tg_sessions (session_id, created_at) VALUES ($1, $2)',
            session_id, datetime.utcnow()
        )
    return {'session_id': session_id}

def _registration_required():
    # Keep the legacy HTTP status and detail. Session 404s have no such code.
    return JSONResponse(status_code=404, content={
        'code': 'registration_required',
        'detail': 'Пользователь не найден в системе IQ Barakah',
    })


@app.get('/mobile/auth/tg-check')
async def mobile_tg_check(session_id: str):
    """Поллинг из мобильного приложения. В отличие от /auth/tg-check (PWA), не создаёт
    нового пользователя — ищет существующего ученика бота по tg_id и требует
    записи в participants, в том числе для выпускника."""
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        row = await conn.fetchrow(
            'SELECT tg_id, confirmed, created_at FROM pwa_tg_sessions WHERE session_id=$1',
            session_id
        )
        if not row:
            raise HTTPException(404, 'Сессия не найдена')
        if (datetime.utcnow() - row['created_at']).total_seconds() > 600:
            raise HTTPException(410, 'Сессия истекла')
        if not row['confirmed']:
            return {'status': 'pending'}

        user = await conn.fetchrow('SELECT id FROM users WHERE id=$1', row['tg_id'])
        if not user:
            return _registration_required()
        # Выпускники сохраняются в participants с is_active=FALSE. Это означает
        # завершение текущей программы, а не отзыв доступа к приложению.
        participant = await conn.fetchrow(
            'SELECT id FROM participants WHERE user_id=$1', row['tg_id']
        )
        if not participant:
            raise HTTPException(403, 'Программа ещё не активирована куратором')

    return {'status': 'ok', 'access_token': make_mobile_token(row['tg_id']), 'token_type': 'bearer'}

async def _current_program(conn, user_id: int, *, lock: bool = False):
    query = '''SELECT id, level, week, vakt_level, is_active, activated_at, graduated_at
               FROM participants WHERE user_id=$1
               ORDER BY is_active DESC, id DESC LIMIT 1'''
    if lock:
        query += ' FOR UPDATE'
    row = await conn.fetchrow(query, user_id)
    if not row or row['level'] == 'А':
        return row
    access = await conn.fetchrow(ACCESS_SQL.replace(':uid', '$1'), user_id)
    if access and access['forum'] and not access['paid_path']:
        credits = await conn.fetch(START_CREDITS_SQL.replace(':uid', '$1'), user_id)
        return {**row, **start_position(credits, row['is_active'])}
    return row

@app.get('/mobile/participant')
async def mobile_participant(tg_id: int = Depends(verify_mobile_token)):
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        p = await _current_program(conn, tg_id)
    if not p:
        raise HTTPException(404, 'Участник не найден')
    return {key: p[key] for key in ('level', 'week', 'vakt_level', 'is_active')}

def _diagnostic_levels(scores: List[int]) -> dict:
    cleaned = [max(0, min(3, int(score))) for score in scores]
    if not cleaned or len(cleaned) > 20:
        raise HTTPException(400, 'Некорректный результат диагностики')
    pct = round(sum(cleaned) / (len(cleaned) * 3) * 100)
    if pct <= 25:
        level_key = 'А'
        vakt_level = 'I'
    elif pct <= 50:
        level_key = 'Б'
        vakt_level = 'II'
    else:
        level_key = 'В'
        vakt_level = 'III'
    return {'scores': cleaned, 'pct': pct, 'level_key': level_key, 'vakt_level': vakt_level}

@app.post('/mobile/diagnostic-result')
async def mobile_save_diagnostic_result(
    req: MobileDiagnosticResultReq,
    tg_id: int = Depends(verify_mobile_token),
):
    """Сохраняет диагностику из PWA в общую историю бота и обновляет только
    сложность уроков (participants.vakt_level). Программу А/Б/В не меняем:
    она связана с оплатой и активацией куратором.
    """
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    result = _diagnostic_levels(req.scores)
    async with db_pool.acquire() as conn:
        async with conn.transaction():
            participant = await conn.fetchrow(
                'SELECT id FROM participants WHERE user_id=$1 ORDER BY is_active DESC, id DESC LIMIT 1',
                tg_id,
            )
            if not participant:
                raise HTTPException(404, 'Участник не найден')
            await conn.execute(
                '''INSERT INTO diag_results (user_id, scores, level_key, pct, created_at)
                   VALUES ($1, $2, $3, $4, $5)''',
                tg_id,
                result['scores'],
                result['level_key'],
                result['pct'],
                datetime.utcnow(),
            )
            await conn.execute(
                'UPDATE participants SET vakt_level=$1 WHERE id=$2',
                result['vakt_level'],
                participant['id'],
            )
    return {
        'ok': True,
        'pct': result['pct'],
        'level_key': result['level_key'],
        'vakt_level': result['vakt_level'],
    }

def _clean_optional(value: Optional[str], max_length: int) -> Optional[str]:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned[:max_length] or None

# The bot owns tariff names and base prices. PWA only exposes the two tariffs
# that are eligible for self-service checkout.
PAYMENT_TARIFFS = {
    tariff_id: get_tariff_view(tariff_id, 'ru')
    for tariff_id in ('vakt', 's1_month')
}

def _yookassa_credentials() -> Tuple[str, str]:
    shop_id = os.environ.get('YOOKASSA_SHOP_ID', '').strip()
    secret_key = os.environ.get('YOOKASSA_SECRET_KEY', '').strip()
    if not shop_id or not secret_key:
        raise HTTPException(503, 'Оплата временно недоступна')
    return shop_id, secret_key

def _yookassa_request_sync(
    method: str,
    path: str,
    payload: Optional[dict] = None,
    idempotency_key: Optional[str] = None,
) -> dict:
    shop_id, secret_key = _yookassa_credentials()
    auth = base64.b64encode(f'{shop_id}:{secret_key}'.encode()).decode()
    body = json.dumps(payload).encode() if payload is not None else None
    headers = {'Authorization': f'Basic {auth}', 'Content-Type': 'application/json'}
    if idempotency_key:
        headers['Idempotence-Key'] = idempotency_key
    request = UrlRequest(
        f'https://api.yookassa.ru/v3{path}',
        data=body,
        headers=headers,
        method=method,
    )
    try:
        with urlopen(request, timeout=15) as response:
            return json.loads(response.read().decode())
    except HTTPError as exc:
        # Do not return or log credentials/payment data from the provider response.
        print(f'YooKassa HTTP error: {exc.code}', flush=True)
        raise RuntimeError('payment provider rejected request') from exc
    except (URLError, TimeoutError, json.JSONDecodeError) as exc:
        print(f'YooKassa connection error: {type(exc).__name__}', flush=True)
        raise RuntimeError('payment provider unavailable') from exc

async def _yookassa_request(
    method: str,
    path: str,
    payload: Optional[dict] = None,
    idempotency_key: Optional[str] = None,
) -> dict:
    return await asyncio.to_thread(
        _yookassa_request_sync, method, path, payload, idempotency_key
    )

async def _payment_price(conn: asyncpg.Connection, tg_id: int, tariff_id: str) -> Tuple[int, Optional[str]]:
    tariff = PAYMENT_TARIFFS[tariff_id]
    price = int(tariff['price'])
    offer = None
    now = int(time.time())
    if tariff_id == 'vakt':
        expires = await conn.fetchval(
            "SELECT value FROM bot_settings WHERE key=$1", f'korablik_offer:{tg_id}'
        )
        try:
            if expires and int(expires) > now:
                price, offer = 999, 'Специальная цена после диагностики'
        except (TypeError, ValueError):
            pass
    elif tariff_id == 's1_month':
        expires = await conn.fetchval(
            "SELECT value FROM bot_settings WHERE key=$1", f's1_offer_at:{tg_id}'
        )
        try:
            if expires and int(expires) > now:
                price, offer = 3_500, 'Специальная цена после IQ Barakah Старт'
        except (TypeError, ValueError):
            pass
    return price, offer

@app.get('/mobile/payments/catalog')
async def mobile_payment_catalog(tg_id: int = Depends(verify_mobile_token)):
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    _yookassa_credentials()
    async with db_pool.acquire() as conn:
        rows = []
        for tariff_id, tariff in PAYMENT_TARIFFS.items():
            price, offer = await _payment_price(conn, tg_id, tariff_id)
            paid = bool(await conn.fetchval(
                '''SELECT EXISTS(SELECT 1 FROM bot_payments
                   WHERE user_id=$1 AND tariff_id=$2 AND status='paid')''',
                tg_id, tariff_id,
            ))
            rows.append({
                'id': tariff_id,
                'name': tariff['name'],
                'description': tariff['desc'],
                'price': price,
                'offer': offer,
                'paid': paid,
            })
    return {'tariffs': rows, 'currency': 'RUB'}

@app.post('/mobile/payments', status_code=201)
async def mobile_create_payment(
    req: MobilePaymentCreateReq,
    tg_id: int = Depends(verify_mobile_token),
):
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    _yookassa_credentials()
    tariff = PAYMENT_TARIFFS[req.tariff_id]

    async with db_pool.acquire() as conn:
        async with conn.transaction():
            # One creator per user/tariff at a time, including across API replicas.
            await conn.execute(
                'SELECT pg_advisory_xact_lock(hashtext($1))',
                f'iqb-payment:{tg_id}:{req.tariff_id}',
            )
            if await conn.fetchval(
                '''SELECT EXISTS(SELECT 1 FROM bot_payments
                   WHERE user_id=$1 AND tariff_id=$2 AND status='paid')''',
                tg_id, req.tariff_id,
            ):
                raise HTTPException(409, 'Этот тариф уже оплачен')

            pending = await conn.fetchrow(
                '''SELECT id, yoo_payment_id FROM bot_payments
                   WHERE user_id=$1 AND tariff_id=$2 AND status='pending'
                     AND created_at > NOW() - INTERVAL '15 minutes'
                   ORDER BY created_at DESC LIMIT 1''',
                tg_id, req.tariff_id,
            )
            if pending and pending['yoo_payment_id']:
                try:
                    existing = await _yookassa_request(
                        'GET', f"/payments/{pending['yoo_payment_id']}"
                    )
                    confirmation_url = (existing.get('confirmation') or {}).get('confirmation_url')
                    if existing.get('status') == 'pending' and confirmation_url:
                        return {
                            'payment_id': pending['yoo_payment_id'],
                            'confirmation_url': confirmation_url,
                            'status': 'pending',
                            'reused': True,
                        }
                except RuntimeError:
                    pass

            price, _ = await _payment_price(conn, tg_id, req.tariff_id)
            user = await conn.fetchrow(
                '''SELECT u.name, COALESCE(NULLIF(u.email, ''), NULLIF(p.email, '')) AS email
                   FROM users u LEFT JOIN pwa_users p ON p.tg_id=u.id
                   WHERE u.id=$1''',
                tg_id,
            )
            if not user:
                raise HTTPException(404, 'Пользователь не найден')

            local_payment_id = await conn.fetchval(
                '''INSERT INTO bot_payments (user_id, tariff_id, amount, email_used, status)
                   VALUES ($1,$2,$3,$4,'pending') RETURNING id''',
                tg_id, req.tariff_id, price, user['email'],
            )
            description = f"{tariff['name']} — IQ Barakah"
            return_url = os.environ.get(
                'PAYMENT_RETURN_URL', 'https://iq-barakah.ru/pwa/?payment=return'
            ).strip()
            payload = {
                'amount': {'value': f'{price}.00', 'currency': 'RUB'},
                'capture': True,
                'confirmation': {'type': 'redirect', 'return_url': return_url},
                'description': description,
                'metadata': {
                    'local_payment_id': str(local_payment_id),
                    'tariff_id': req.tariff_id,
                    'user_id': str(tg_id),
                    'source': 'pwa',
                },
                'receipt': {
                    'customer': {'email': user['email'] or 'noreply@iq-barakah.ru'},
                    'items': [{
                        'description': description[:128],
                        'quantity': '1.00',
                        'amount': {'value': f'{price}.00', 'currency': 'RUB'},
                        'vat_code': 1,
                        'payment_mode': 'full_payment',
                        'payment_subject': 'service',
                    }],
                },
            }
            try:
                created = await _yookassa_request(
                    'POST', '/payments', payload, str(uuid.uuid4())
                )
            except RuntimeError:
                await conn.execute(
                    "UPDATE bot_payments SET status='failed' WHERE id=$1", local_payment_id
                )
                raise HTTPException(502, 'Не удалось создать платёж. Попробуйте позже.')

            provider_id = created.get('id')
            confirmation_url = (created.get('confirmation') or {}).get('confirmation_url')
            if not provider_id or not confirmation_url:
                await conn.execute(
                    "UPDATE bot_payments SET status='failed' WHERE id=$1", local_payment_id
                )
                raise HTTPException(502, 'Платёжный сервис вернул неполный ответ')
            await conn.execute(
                'UPDATE bot_payments SET yoo_payment_id=$1 WHERE id=$2',
                provider_id, local_payment_id,
            )
    return {
        'payment_id': provider_id,
        'confirmation_url': confirmation_url,
        'status': created.get('status', 'pending'),
        'reused': False,
    }

@app.get('/mobile/payments/{payment_id}')
async def mobile_payment_status(
    payment_id: str,
    tg_id: int = Depends(verify_mobile_token),
):
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        row = await conn.fetchrow(
            '''SELECT status, tariff_id, amount FROM bot_payments
               WHERE yoo_payment_id=$1 AND user_id=$2''',
            payment_id, tg_id,
        )
        if not row:
            raise HTTPException(404, 'Платёж не найден')
        participant = await _current_program(conn, tg_id)
    provider_status = None
    if row['status'] == 'pending':
        try:
            provider_status = (await _yookassa_request('GET', f'/payments/{payment_id}')).get('status')
        except RuntimeError:
            pass
    return {
        'payment_id': payment_id,
        'tariff_id': row['tariff_id'],
        'amount': int(row['amount']),
        'status': row['status'],
        'provider_status': provider_status,
        'activated': bool(participant and participant['is_active']),
        'level': participant['level'] if participant else None,
    }

@app.get('/mobile/profile')
async def mobile_profile(tg_id: int = Depends(verify_mobile_token), lessons: bool = False):
    """Единый кабинет ученика для native-приложения и PWA.

    Денежные показатели строятся только по successful payments. Поле
    charity_reserved — расчётный резерв 20%, а не заявление о фактическом
    банковском переводе благотворительной организации.
    """
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        async with conn.transaction():
            user = await conn.fetchrow(
                '''SELECT id, name, username, email, phone, referral_code,
                          barakah_balance, created_at
                   FROM users WHERE id=$1''',
                tg_id,
            )
            if not user:
                raise HTTPException(404, 'Пользователь не найден')

            email_login_enabled = bool(await conn.fetchval(
                '''SELECT EXISTS(
                       SELECT 1 FROM pwa_users
                       WHERE tg_id=$1 AND LOWER(email)=LOWER($2)
                   )''',
                tg_id,
                user['email'] or '',
            ))

            referral_code = user['referral_code']
            if not referral_code:
                referral_code = f"{tg_id}{secrets.token_hex(3).upper()}"
                await conn.execute(
                    'UPDATE users SET referral_code=$1, updated_at=NOW() WHERE id=$2',
                    referral_code, tg_id,
                )

            task_records = await conn.fetch(
                'SELECT date, habits FROM tracker_records WHERE user_id=$1', tg_id
            )
            task_marks_completed = count_task_marks(task_records)
            current = await _current_program(conn, tg_id)
            acknowledged_steps = await conn.fetch('SELECT level, week FROM week_acks WHERE user_id=$1 ORDER BY level, week', tg_id)
            progress = await conn.fetchrow(
                '''SELECT
                     (SELECT COUNT(*) FROM week_acks WHERE user_id=$1) AS weeks_completed,
                     (SELECT COUNT(*) FROM task_completions WHERE user_id=$1) AS tasks_completed,
                     (SELECT COUNT(DISTINCT date) FROM tracker_records WHERE user_id=$1) AS tracker_days,
                     (SELECT COUNT(*) FROM muhasaba_logs WHERE user_id=$1) AS muhasaba_count,
                     (SELECT COUNT(*) FROM diag_results WHERE user_id=$1) AS diagnostics_count,
                     (SELECT MIN(acked_at) FROM week_acks WHERE user_id=$1) AS first_step_at,
                     (SELECT MAX(acked_at) FROM week_acks WHERE user_id=$1) AS last_step_at''',
                tg_id,
            )
            payments = await conn.fetchrow(
                '''SELECT COALESCE(SUM(amount), 0) AS paid_total,
                          COUNT(*) AS payments_count
                   FROM bot_payments
                   WHERE user_id=$1 AND status='paid' ''',
                tg_id,
            )
            referral_summary = await conn.fetchrow(
                '''SELECT
                     COUNT(DISTINCT invited.id) AS invited_count,
                     COUNT(DISTINCT p.user_id) FILTER (WHERE p.is_active=TRUE) AS active_count,
                     COUNT(DISTINCT p.user_id) FILTER (WHERE p.graduated_at IS NOT NULL) AS graduated_count,
                     COUNT(DISTINCT paid.user_id) AS paid_count,
                     COALESCE(SUM(paid.amount), 0) AS paid_total
                   FROM users invited
                   LEFT JOIN participants p ON p.user_id=invited.id
                   LEFT JOIN (
                     SELECT user_id, SUM(amount) AS amount
                     FROM bot_payments WHERE status='paid' GROUP BY user_id
                   ) paid ON paid.user_id=invited.id
                   WHERE invited.referred_by=$1''',
                tg_id,
            )
            referrals = await conn.fetch(
                '''SELECT invited.id, split_part(invited.name, ' ', 1) AS first_name,
                          p.level, p.week, p.is_active, p.graduated_at,
                          COUNT(DISTINCT wa.id) AS completed_steps,
                          COALESCE(MAX(paid.amount), 0) AS paid_total
                   FROM users invited
                   LEFT JOIN participants p ON p.user_id=invited.id
                   LEFT JOIN week_acks wa ON wa.user_id=invited.id
                   LEFT JOIN (
                     SELECT user_id, SUM(amount) AS amount
                     FROM bot_payments WHERE status='paid' GROUP BY user_id
                   ) paid ON paid.user_id=invited.id
                   WHERE invited.referred_by=$1
                   GROUP BY invited.id, invited.name, p.level, p.week, p.is_active, p.graduated_at
                   ORDER BY invited.created_at DESC
                   LIMIT 50''',
                tg_id,
            )
            community = await conn.fetchrow(
                "SELECT COALESCE(SUM(amount), 0) AS paid_total FROM bot_payments WHERE status='paid'"
            )

    own_paid = int(payments['paid_total'] or 0)
    referral_paid = int(referral_summary['paid_total'] or 0)
    community_paid = int(community['paid_total'] or 0)
    return {
        **({'lessons': _season_materials(current)} if lessons else {}),
        'personal': {
            'name': user['name'],
            'username': user['username'],
            'email': user['email'],
            'phone': user['phone'],
            'auth_provider': 'telegram',
            'email_login_enabled': email_login_enabled,
            'member_since': user['created_at'].isoformat() if user['created_at'] else None,
        },
        'program': {
            'level': current['level'] if current else None,
            'week': current['week'] if current else None,
            'vakt_level': current['vakt_level'] if current else None,
            'is_active': bool(current['is_active']) if current else False,
            'activated_at': current['activated_at'].isoformat() if current and current['activated_at'] else None,
            'graduated_at': current['graduated_at'].isoformat() if current and current['graduated_at'] else None,
            'weeks_completed': min(30, int(progress['weeks_completed'] or 0)),
            'acknowledged_steps': [dict(row) for row in acknowledged_steps],
            'tasks_completed': task_marks_completed,
            'legacy_tasks_completed': int(progress['tasks_completed'] or 0),
            'tracker_days': int(progress['tracker_days'] or 0),
            'muhasaba_count': int(progress['muhasaba_count'] or 0),
            'diagnostics_count': int(progress['diagnostics_count'] or 0),
            'first_step_at': progress['first_step_at'].isoformat() if progress['first_step_at'] else None,
            'last_step_at': progress['last_step_at'].isoformat() if progress['last_step_at'] else None,
        },
        'referral': {
            'code': referral_code,
            'link': f'https://t.me/iqbaraka_bot?start=ref_{referral_code}',
            'invited_count': int(referral_summary['invited_count'] or 0),
            'active_count': int(referral_summary['active_count'] or 0),
            'graduated_count': int(referral_summary['graduated_count'] or 0),
            'paid_count': int(referral_summary['paid_count'] or 0),
            'paid_total': referral_paid,
            'barakah_balance': int(user['barakah_balance'] or 0),
            'people': [
                {
                    'first_name': row['first_name'] or 'Участник',
                    'level': row['level'],
                    'week': row['week'],
                    'is_active': bool(row['is_active']) if row['is_active'] is not None else False,
                    'graduated': row['graduated_at'] is not None,
                    'completed_steps': int(row['completed_steps'] or 0),
                    'has_paid': int(row['paid_total'] or 0) > 0,
                }
                for row in referrals
            ],
        },
        'charity': {
            'percent': 20,
            'own_reserved': round(own_paid * 0.20),
            'referral_reserved': round(referral_paid * 0.20),
            'community_reserved': round(community_paid * 0.20),
            'transferred': None,
            'basis': 'paid_non_refunded',
        },
        'payments': {
            'paid_total': own_paid,
            'payments_count': int(payments['payments_count'] or 0),
        },
    }

@app.put('/mobile/profile')
async def mobile_update_profile(
    req: MobileProfileUpdateReq,
    tg_id: int = Depends(verify_mobile_token),
):
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    name = req.name.strip()
    if len(name) < 2 or len(name) > 256:
        raise HTTPException(400, 'Укажите корректное ФИО')
    email = _clean_optional(req.email, 256)
    phone = _clean_optional(req.phone, 32)
    if email and ('@' not in email or email.startswith('@') or email.endswith('@')):
        raise HTTPException(400, 'Укажите корректный email')
    async with db_pool.acquire() as conn:
        result = await conn.execute(
            '''UPDATE users SET name=$1, email=$2, phone=$3, updated_at=NOW()
               WHERE id=$4''',
            name, email.lower() if email else None, phone, tg_id,
        )
    if result == 'UPDATE 0':
        raise HTTPException(404, 'Пользователь не найден')
    return {'ok': True}

DELETED_PAYMENTS_USER_ID = -1

def _protected_account_ids() -> set[int]:
    values = [
        os.environ.get('CURATOR_ID', ''),
        *os.environ.get('ACCOUNT_DELETION_PROTECTED_IDS', '').split(','),
    ]
    protected: set[int] = set()
    for value in values:
        try:
            protected.add(int(value.strip()))
        except (TypeError, ValueError):
            continue
    return protected

@app.delete('/mobile/account')
async def mobile_delete_account(
    req: MobileAccountDeleteReq,
    tg_id: int = Depends(verify_mobile_token),
):
    """Permanently remove a student's account and personal learning data.

    Paid transaction rows are retained only as anonymised financial records:
    they are reassigned to a non-login tombstone user and their receipt email is
    erased. The operation is transactional so a foreign-key or database failure
    cannot leave a partially deleted account.
    """
    confirmation = req.confirmation.strip().encode('utf-8')
    if not hmac.compare_digest(confirmation, 'УДАЛИТЬ'.encode('utf-8')):
        raise HTTPException(400, 'Введите УДАЛИТЬ для подтверждения')
    if tg_id in _protected_account_ids():
        raise HTTPException(403, 'Этот служебный аккаунт нельзя удалить из приложения')
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')

    async with db_pool.acquire() as conn:
        async with conn.transaction():
            user = await conn.fetchrow('SELECT id FROM users WHERE id=$1 FOR UPDATE', tg_id)
            if not user:
                return {'ok': True, 'already_deleted': True}

            pwa_user = await conn.fetchrow('SELECT id FROM pwa_users WHERE tg_id=$1', tg_id)

            # Keep legally relevant payment facts without retaining a link to
            # the deleted Telegram account or its receipt email.
            await conn.execute(
                '''INSERT INTO users (id, name, language_code, barakah_balance, charity_consent)
                   VALUES ($1, $2, 'ru', 0, FALSE)
                   ON CONFLICT (id) DO NOTHING''',
                DELETED_PAYMENTS_USER_ID,
                'Удалённый пользователь',
            )
            await conn.execute(
                'UPDATE bot_payments SET user_id=$1, email_used=NULL WHERE user_id=$2',
                DELETED_PAYMENTS_USER_ID,
                tg_id,
            )

            # Preserve other students but remove their relationship to the
            # deleted referrer.
            await conn.execute('UPDATE users SET referred_by=NULL WHERE referred_by=$1', tg_id)
            await conn.execute(
                'UPDATE barakah_transactions SET ref_user_id=NULL WHERE ref_user_id=$1',
                tg_id,
            )

            await conn.execute('DELETE FROM push_tokens WHERE user_id=$1', tg_id)
            await conn.execute('DELETE FROM pwa_tg_sessions WHERE tg_id=$1', tg_id)
            await conn.execute('DELETE FROM pairs WHERE uid1=$1 OR uid2=$1', tg_id)
            await conn.execute('DELETE FROM barakah_transactions WHERE user_id=$1', tg_id)
            await conn.execute('DELETE FROM task_completions WHERE user_id=$1', tg_id)
            await conn.execute('DELETE FROM wheel_records WHERE user_id=$1', tg_id)
            await conn.execute('DELETE FROM tracker_records WHERE user_id=$1', tg_id)
            await conn.execute('DELETE FROM week_acks WHERE user_id=$1', tg_id)
            await conn.execute('DELETE FROM muhasaba_logs WHERE user_id=$1', tg_id)
            await conn.execute('DELETE FROM diag_results WHERE user_id=$1', tg_id)
            await conn.execute('DELETE FROM participants WHERE user_id=$1', tg_id)

            if pwa_user:
                await conn.execute(
                    'DELETE FROM pwa_analytics WHERE uid=$1 OR uid=$2',
                    str(tg_id),
                    str(pwa_user['id']),
                )
                # pwa_tracker, pwa_wheel and pwa_ship cascade from pwa_users.
                await conn.execute('DELETE FROM pwa_users WHERE id=$1', pwa_user['id'])
            else:
                await conn.execute('DELETE FROM pwa_analytics WHERE uid=$1', str(tg_id))

            await conn.execute('DELETE FROM users WHERE id=$1', tg_id)

    return {'ok': True, 'already_deleted': False}

@app.get('/mobile/cohort-count')
async def mobile_cohort_count(tg_id: int = Depends(verify_mobile_token)):
    """Сколько ещё активных участников сейчас на том же шаге — для джамаат-эффекта
    на главном экране («с тобой ещё N братьев»). Считает только реальных активных
    участников, без выдумок."""
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        me = await _current_program(conn, tg_id)
        if not me or not me['is_active']:
            raise HTTPException(404, 'Участник не найден')
        row = await conn.fetchrow(
            '''SELECT COUNT(*) AS cnt FROM participants
               WHERE level=$1 AND week=$2 AND is_active=TRUE AND user_id != $3''',
            me['level'], me['week'], tg_id
        )
    return {'count': row['cnt']}

LEVEL_OFFSET = {'А': 0, 'Б': 6, 'В': 14, 'Г': 22}

# ── Private practice shared by PWA and Telegram ────────────────────────────────

PracticeText = Annotated[str, Field(max_length=300, pattern=r'^[^\x00]*$')]

class MobilePracticeReq(BaseModel):
    model_config = ConfigDict(strict=True, extra='forbid', str_strip_whitespace=True)

    date: str = Field(pattern=r'^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
    step: int = Field(ge=1, le=30)
    skill: Literal['I', 'II', 'III']
    revision: int = Field(ge=0, lt=2**31 - 1)
    variant: int = Field(ge=0, le=1)
    status: Literal['stuck', 'continuing', 'done']
    reason: Optional[int] = Field(ge=0, le=1)
    answer: PracticeText
    obstacle: PracticeText
    next: PracticeText

def _practice_task(level: str, week: int, skill: str) -> str:
    lesson = _load_lesson_content(level, week) or {}
    tasks = lesson.get('tasks', {}).get(skill, [])
    # For the intermediate delegation lesson, task 1 is the priority matrix.
    index = 1 if level == 'В' and week == 8 and skill == 'II' else 0
    return tasks[index] if len(tasks) > index else ''

async def _save_practice(conn, tg_id: int, today, req: MobilePracticeReq):
    # Revision zero can only create an entry. A stale update cannot insert a
    # missing entry or overwrite a newer answer from the other client.
    values = (tg_id, today, req.step, req.skill, req.variant, req.status,
              req.reason, req.answer, req.obstacle, req.next)
    if req.revision == 0:
        saved = await conn.fetchval(
            '''INSERT INTO mobile_practice
                   (user_id, date, step, skill, variant, status, reason, answer, obstacle, next)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
               ON CONFLICT DO NOTHING RETURNING revision''',
            *values,
        )
    else:
        saved = await conn.fetchval(
            '''UPDATE mobile_practice
               SET variant=$5, status=$6, reason=$7, answer=$8, obstacle=$9, next=$10,
                   revision=revision+1, updated_at=clock_timestamp()
               WHERE user_id=$1 AND date=$2 AND step=$3 AND skill=$4 AND revision=$11
               RETURNING revision''',
            *values, req.revision,
        )
    if saved is None:
        raise HTTPException(409, 'Запись изменилась. Обновите практику перед сохранением.')

def _program_step(level, week) -> Optional[int]:
    if level in LEVEL_OFFSET and week and 1 <= week <= LEVEL_WEEKS[level]:
        return LEVEL_OFFSET[level] + week
    return None

def _practice_position(p) -> Tuple[int, str, bool]:
    if not p:
        raise HTTPException(404, 'Участник не найден')
    step = _program_step(p['level'], p['week'])
    if step is None:
        raise HTTPException(409, 'Текущий шаг программы недоступен')
    skill = p['vakt_level'] if p['vakt_level'] in ('I', 'II', 'III') else 'I'
    return step, skill, bool(p['is_active'])

async def _practice_snapshot(tg_id: int, req: Optional[MobilePracticeReq] = None):
    if not db_pool:
        raise HTTPException(503, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        async with conn.transaction(readonly=req is None):
            # Serialize edits with lesson completion, without advancing the lesson.
            p = await _current_program(conn, tg_id, lock=req is not None)
            step, skill, active = _practice_position(p)
            level, week = p['level'], p['week']
            # One calendar day for both clients, including across a midnight lock wait.
            today = await conn.fetchval("SELECT (clock_timestamp() AT TIME ZONE 'Europe/Moscow')::date")
            if req is not None:
                if not active:
                    raise HTTPException(403, 'Доступ к программе не активен')
                if (req.date, req.step, req.skill) != (today.isoformat(), step, skill):
                    raise HTTPException(409, 'День или урок изменился. Обновите практику.')
                await _save_practice(conn, tg_id, today, req)
            rows = await conn.fetch(
                '''SELECT date, step, skill, revision, variant, status, reason, answer, obstacle, next
                   FROM mobile_practice
                   WHERE user_id=$1 AND date BETWEEN $2 AND $3
                   ORDER BY date DESC, updated_at DESC, step DESC, skill DESC''',
                tg_id, today - timedelta(days=6), today,
            )
    return JSONResponse({
        'today': today.isoformat(), 'step': step, 'skill': skill, 'active': active,
        'task': _practice_task(level, week, skill) if active else '',
        'entries': [{**row, 'date': row['date'].isoformat()} for row in rows],
    }, headers={'Cache-Control': 'private, no-store'})

@app.get('/mobile/practice')
async def mobile_practice(tg_id: int = Depends(verify_mobile_token)):
    return await _practice_snapshot(tg_id)

@app.post('/mobile/practice')
async def mobile_save_practice(req: MobilePracticeReq, tg_id: int = Depends(verify_mobile_token)):
    if (req.status == 'done' and not req.answer
            or req.status == 'continuing' and not req.next
            or req.status == 'stuck' and req.reason is None):
        raise HTTPException(422, 'Укажите результат, следующее действие или причину затруднения.')
    return await _practice_snapshot(tg_id, req)

@app.get('/mobile/journey')
async def mobile_journey(tg_id: int = Depends(verify_mobile_token)):
    """Private snapshot of the current step, recorded credits and daily activity."""
    if not db_pool:
        raise HTTPException(503, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        async with conn.transaction(isolation='repeatable_read', readonly=True):
            step, skill, active = _practice_position(await _current_program(conn, tg_id))
            today = await conn.fetchval("SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Moscow')::date")
            start = today - timedelta(days=13)
            acks = await conn.fetch('SELECT level, week FROM week_acks WHERE user_id=$1', tg_id)
            records = await conn.fetch('SELECT date, habits FROM tracker_records WHERE user_id=$1', tg_id)
            practice = await conn.fetch(
                '''SELECT date, status, COUNT(*) AS total FROM mobile_practice
                   WHERE user_id=$1 AND date BETWEEN $2 AND $3 GROUP BY date, status''',
                tg_id, start, today,
            )
            # Legacy timestamps are UTC without an offset. Explicit timestamptz casts
            # under UTC preserve both those values and the newer timezone-aware ones.
            await conn.execute("SET LOCAL TIME ZONE 'UTC'")
            reflections = await conn.fetch(
                '''SELECT (created_at::timestamptz AT TIME ZONE 'Europe/Moscow')::date AS date,
                          COUNT(*) AS total FROM muhasaba_logs WHERE user_id=$1 GROUP BY 1''',
                tg_id,
            )
            # Filter invalid legacy scores before LIMIT so a malformed save
            # cannot displace a previous assessment or invent a score.
            wheel = await conn.fetch(
                '''SELECT (w.created_at::timestamptz AT TIME ZONE 'Europe/Moscow')::date AS date,
                          valid.scores
                   FROM wheel_records w
                   CROSS JOIN LATERAL (
                       SELECT jsonb_object_agg(key, value) AS scores
                       FROM jsonb_each(CASE WHEN jsonb_typeof(w.scores)='object' THEN w.scores ELSE '{}'::jsonb END)
                       WHERE jsonb_typeof(value)='number' AND value BETWEEN '1'::jsonb AND '10'::jsonb
                   ) valid
                   WHERE w.user_id=$1 AND w.created_at IS NOT NULL AND valid.scores IS NOT NULL
                   ORDER BY w.created_at DESC, w.id DESC LIMIT 2''',
                tg_id,
            )

    completed = {_program_step(row['level'], row['week']) for row in acks}
    completed.discard(None)
    fields = (*BUCKETS, 'reflections', 'done', 'continuing', 'stuck')
    days = {start + timedelta(days=i): dict.fromkeys(fields, 0) for i in range(14)}
    # Count retained checks on their own date. Projecting weekly or lifetime
    # habits forward would count the same mark again on every subsequent day.
    for row in records:
        if row['date'] not in days or not isinstance(row['habits'], dict):
            continue
        for key in BUCKETS:
            marks = row['habits'].get(key)
            if isinstance(marks, dict):
                days[row['date']][key] = sum(value is True for value in marks.values())
    for row in practice:
        days[row['date']][row['status']] = row['total']
    for row in reflections:
        if row['date'] in days:
            days[row['date']]['reflections'] = row['total']
    return JSONResponse({
        'today': today.isoformat(), 'step': step, 'skill': skill, 'active': active,
        'completed': sorted(completed), 'tasks': count_task_marks(records),
        'reflections': sum(row['total'] for row in reflections),
        'tracker_days': len({row['date'] for row in records if row['date'] is not None}),
        'days': [{'date': day.isoformat(), **counts} for day, counts in days.items()],
        'wheel': [{'date': row['date'].isoformat(), 'scores': row['scores']} for row in wheel],
    }, headers={'Cache-Control': 'private, no-store'})

@app.get('/mobile/activity-feed')
async def mobile_activity_feed(limit: int = 20, tg_id: int = Depends(verify_mobile_token)):
    """Read-only лента побед — «Ахмад прошёл Шаг 12» — из week_acks, той же таблицы,
    что и весь остальной прогресс. Не чат, только видимость чужих завершённых шагов
    для социального эффекта. Имя показываем только по первому слову — приватность."""
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    limit = max(1, min(limit, 50))
    async with db_pool.acquire() as conn:
        rows = await conn.fetch(
            '''SELECT wa.user_id, wa.level, wa.week, wa.acked_at, u.name
               FROM week_acks wa
               JOIN users u ON u.id = wa.user_id
               ORDER BY wa.acked_at DESC
               LIMIT $1''',
            limit,
        )
    return [
        {
            'first_name': (r['name'] or 'Участник').split()[0],
            'level': r['level'],
            'global_week': LEVEL_OFFSET.get(r['level'], 0) + r['week'],
            'acked_at': r['acked_at'].isoformat(),
            'is_me': r['user_id'] == tg_id,
        }
        for r in rows
    ]

def _lesson_available(program, level, week):
    if not program or program['level'] not in LEVEL_OFFSET:
        return False
    current = _program_step(program['level'], program['week'])
    target = _program_step(level, week)
    return bool(current and target and target <= current)


def _season_materials(program):
    """Authenticated miniapp only. Return the opened part of the paid course."""
    result = {}
    for level in ('Б', 'В', 'Г'):
        for week in range(1, LEVEL_WEEKS[level] + 1):
            if not _lesson_available(program, level, week):
                break
            lesson = _load_lesson_content(level, week)
            quiz = _load_quiz(level, week)
            if not lesson or not quiz:
                raise HTTPException(503, 'Урок пока недоступен')
            result.setdefault(level, []).append({
                'text': lesson['text'], 'hadith': lesson['hadith'],
                'tasks': lesson['tasks'], 'quiz': quiz,
            })
    return result


async def _require_lesson_access(level: str, week: int, tg_id: int):
    if level not in LEVEL_OFFSET or not 1 <= week <= LEVEL_WEEKS[level]:
        raise HTTPException(404, 'Шаг не найден')
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        p = await _current_program(conn, tg_id)
    if not _lesson_available(p, level, week):
        raise HTTPException(403, 'Этот шаг ещё не открыт')

@app.get('/mobile/content/{level}/{week}')
async def mobile_content(level: str, week: int, tg_id: int = Depends(verify_mobile_token)):
    await _require_lesson_access(level, week, tg_id)
    lesson = _load_lesson_content(level, week)
    if not lesson:
        raise HTTPException(404, 'Урок не найден')
    return lesson

@app.get('/mobile/quiz/{level}/{week}')
async def mobile_quiz(level: str, week: int, tg_id: int = Depends(verify_mobile_token)):
    """Вопросы для проверки понимания шага — те же, что задаёт бот
    (bot_v2/services/step_tests.get_test), экспортированы в JSON заранее."""
    await _require_lesson_access(level, week, tg_id)
    quiz = _load_quiz(level, week)
    if quiz is None:
        raise HTTPException(404, 'Тест не найден')
    return quiz

class WeekAckReq(BaseModel):
    level: str
    week: int
    answers: Optional[List[StrictInt]] = None

@app.post('/mobile/week-ack')
async def mobile_week_ack(req: WeekAckReq, tg_id: int = Depends(verify_mobile_token)):
    """Отмечает шаг пройденным. По достижении последнего шага уровня участник
    «выпускается» (is_active=FALSE, graduated_at=NOW()) — точно так же, как это
    делает бот (ParticipantRepo.graduate) при переходе на следующий сезон. Дальше
    вход в приложение снова возможен только после активации куратором на новый
    уровень — мобильное приложение НЕ продвигает участника между уровнями само."""
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    if req.level not in LEVEL_WEEKS or not 1 <= req.week <= LEVEL_WEEKS[req.level]:
        raise HTTPException(400, 'Некорректный шаг программы')
    graduated = False
    async with db_pool.acquire() as conn:
        async with conn.transaction():
            # Lock before checking or inserting the acknowledgement. Repeated
            # requests must not advance the position twice or affect another row.
            p = await _current_program(conn, tg_id, lock=True)
            if not p:
                raise HTTPException(404, 'Участник не найден')
            if p.get('forum_projection') and req.level != 'А':
                raise HTTPException(403, 'Следующий сезон доступен после оплаты «Пути»')
            acknowledged = await conn.fetchval(
                'SELECT EXISTS(SELECT 1 FROM week_acks WHERE user_id=$1 AND level=$2 AND week=$3)',
                tg_id, req.level, req.week,
            )
            if acknowledged:
                return {'ok': True, 'graduated': bool(
                    p['level'] == req.level and p['week'] == req.week and p['graduated_at']
                )}
            if not p['is_active']:
                raise HTTPException(403, 'Программа не активна')
            if p['level'] != req.level or p['week'] != req.week:
                raise HTTPException(409, 'Можно завершить только текущий шаг программы')
            questions = (_load_quiz(req.level, req.week) or {}).get(p['vakt_level'] or 'I', [])
            if not questions:
                raise HTTPException(409, 'Тест шага пока недоступен')
            if not quiz_passed(questions, req.answers):
                raise HTTPException(403, 'Для перехода нужно пройти тест: не менее двух третей верных ответов')
            inserted = await conn.fetchval(
                '''INSERT INTO week_acks (user_id, level, week, acked_at)
                   VALUES ($1,$2,$3,$4)
                   ON CONFLICT ON CONSTRAINT uq_week_ack DO NOTHING RETURNING id''',
                tg_id, req.level, req.week, datetime.utcnow(),
            )
            if inserted is not None:
                if req.level == 'А' and req.week == 6:
                    await conn.fetchval(START_OFFER_SQL.replace(':uid', '$1'), tg_id)
                # A projected Start advances only by genuine quiz credits. The
                # original season position stays intact for a later purchase.
                if p.get('forum_projection'):
                    current = await _current_program(conn, tg_id)
                    return {'ok': True, 'graduated': not current['is_active']}
                if req.week < LEVEL_WEEKS[req.level]:
                    await conn.execute(
                        'UPDATE participants SET week=week+1 WHERE id=$1 AND user_id=$2',
                        p['id'], tg_id,
                    )
                else:
                    await conn.execute(
                        '''UPDATE participants SET is_active=FALSE, graduated_at=$3
                           WHERE id=$1 AND user_id=$2''',
                        p['id'], tg_id, datetime.utcnow(),
                    )
                    graduated = True
    return {'ok': True, 'graduated': graduated}

# Presets reuse the existing mark IDs. Never write a tracker day for a list edit.
HABIT_PRESETS = {
    'fajr': ('namaz', 'Фаджр'), 'zuhr': ('namaz', 'Зухр'), 'asr': ('namaz', 'Аср'),
    'maghrib': ('namaz', 'Магриб'), 'isha': ('namaz', 'Иша'),
    'quran': ('daily', 'Коран'), 'deed': ('daily', 'Доброе дело'),
    'azkar_m': ('daily', 'Утреннее поминание'), 'dhuhr': ('daily', 'Обеденный намаз'),
    'azkar_e': ('daily', 'Вечернее поминание'), 'muhasaba': ('daily', 'Самоотчёт вечера'),
    'lesson': ('weekly', 'Урок недели'), 'call': ('weekly', 'Живой созвон'),
    'guest': ('weekly', 'Пятничный гость'), 'mirror': ('weekly', 'Зеркало прогресса'),
    'letter': ('onetime', 'Письмо себе'), 'anchor': ('onetime', 'Брат/сестра по пути'),
}


class ThemeEdit(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    # A stale tab must not carry a change over to a different login.
    account: str
    palette: Optional[Literal['classic', 'feminine']] = None
    mode: Optional[Literal['light', 'dark', 'system']] = None
    initialize: bool = False


async def _read_theme(conn, tg_id):
    row = await conn.fetchrow(
        '''SELECT u.id::text AS account, COALESCE(t.palette, 'classic') AS palette,
                  COALESCE(t.mode, 'light') AS mode, COALESCE(t.revision, 0) AS revision
           FROM users u LEFT JOIN mobile_theme t ON t.user_id=u.id WHERE u.id=$1''', tg_id)
    if not row:
        raise HTTPException(404, 'Пользователь не найден')
    return dict(row)


@app.get('/mobile/theme')
async def mobile_theme(tg_id: int = Depends(verify_mobile_token)):
    if not db_pool:
        raise HTTPException(503, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        return JSONResponse(await _read_theme(conn, tg_id), headers={'Cache-Control': 'private, no-store'})


@app.post('/mobile/theme')
async def mobile_edit_theme(req: ThemeEdit, tg_id: int = Depends(verify_mobile_token)):
    if req.account != str(tg_id):
        raise HTTPException(409, 'Сменился аккаунт')
    if req.palette is None and req.mode is None:
        raise HTTPException(422, 'Не выбрано оформление')
    if not db_pool:
        raise HTTPException(503, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        # Import the previous browser choice at most once. Concurrent edits of
        # different fields preserve each other even on the first insert.
        row = await conn.fetchrow(
            '''INSERT INTO mobile_theme (user_id, palette, mode)
               SELECT id, COALESCE($2::text, 'classic'), COALESCE($3::text, 'light')
               FROM users WHERE id=$1
               ON CONFLICT (user_id) DO UPDATE
               SET palette=COALESCE($2, mobile_theme.palette),
                   mode=COALESCE($3, mobile_theme.mode), revision=mobile_theme.revision+1
               WHERE NOT $4::boolean
               RETURNING user_id::text AS account, palette, mode, revision''',
            tg_id, req.palette, req.mode, req.initialize)
        return dict(row) if row else await _read_theme(conn, tg_id)


class HabitEdit(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    id: Optional[str] = Field(default=None, min_length=1, max_length=40)
    name: Optional[str] = Field(default=None, min_length=1, max_length=60)
    active: bool


async def _personal_habits(conn, tg_id):
    items = {key: {'id': key, 'label': label, 'bucket': bucket, 'active': False}
             for key, (bucket, label) in HABIT_PRESETS.items()}
    rows = await conn.fetch(
        'SELECT habit_id, label, active FROM mobile_habits WHERE user_id=$1 ORDER BY created_at, habit_id',
        tg_id,
    )
    for row in rows:
        key = row['habit_id']
        if row['label'] is not None:
            items[key] = {'id': key, 'label': row['label'], 'bucket': 'daily'}
        if key in items:
            items[key]['active'] = row['active']
    return list(items.values())


@app.get('/mobile/habits')
async def mobile_habits(tg_id: int = Depends(verify_mobile_token)):
    if not db_pool:
        raise HTTPException(503, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        return await _personal_habits(conn, tg_id)


@app.post('/mobile/habits')
async def mobile_edit_habit(req: HabitEdit, tg_id: int = Depends(verify_mobile_token)):
    if not db_pool:
        raise HTTPException(503, 'База данных не подключена')
    if (req.id is None) == (req.name is None) or (req.name is not None and not req.active):
        raise HTTPException(400, 'Укажите привычку или новое название')
    async with db_pool.acquire() as conn, conn.transaction():
        # Serialise only this account's edits, including concurrent retries by name.
        if not await conn.fetchval('SELECT id FROM users WHERE id=$1 FOR UPDATE', tg_id):
            raise HTTPException(404, 'Пользователь не найден')
        items = await _personal_habits(conn, tg_id)
        key, label = req.id, None
        if req.name is not None:
            name = ' '.join(req.name.split())
            if not name or not name.isprintable():
                raise HTTPException(400, 'Введите название привычки')
            match = next((item for item in items if item['label'].casefold() == name.casefold()), None)
            if match:
                key = match['id']
            else:
                if len(items) - len(HABIT_PRESETS) >= 100:
                    raise HTTPException(409, 'Достигнут предел личных привычек')
                key, label = 'custom_' + uuid.uuid4().hex, name
        elif not any(item['id'] == key for item in items):
            raise HTTPException(404, 'Привычка не найдена')
        await conn.execute(
            '''INSERT INTO mobile_habits (user_id, habit_id, label, active) VALUES ($1,$2,$3,$4)
               ON CONFLICT (user_id, habit_id) DO UPDATE SET active=EXCLUDED.active''',
            tg_id, key, label, req.active,
        )
        return await _personal_habits(conn, tg_id)


@app.get('/mobile/tracker')
async def mobile_tracker(days: int = 30, day: Optional[str] = None, tg_id: int = Depends(verify_mobile_token)):
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    if not 1 <= days <= 366:
        raise HTTPException(400, 'days должен быть от 1 до 366')
    if day:
        try:
            if datetime.strptime(day, '%Y-%m-%d').strftime('%Y-%m-%d') != day:
                raise ValueError()
        except ValueError:
            raise HTTPException(400, 'Некорректная дата')
    async with db_pool.acquire() as conn:
        rows = await conn.fetch(
            'SELECT date, habits FROM tracker_records WHERE user_id=$1 ORDER BY date ASC', tg_id
        )
    projected = project_tracker([{'date': r['date'].isoformat(), 'habits': r['habits']} for r in rows], day)
    latest = list(reversed(projected))[:days]
    if day and not any(r['date'] == day for r in latest):
        latest.append(next(r for r in projected if r['date'] == day))
    return latest

class MobileTrackerReq(BaseModel):
    date: str
    habits: dict[str, dict[str, bool]]

@app.post('/mobile/tracker')
async def mobile_save_tracker(req: MobileTrackerReq, tg_id: int = Depends(verify_mobile_token)):
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    try:
        record_date = datetime.strptime(req.date, '%Y-%m-%d').date()
    except ValueError:
        raise HTTPException(400, 'Некорректная дата, ожидается YYYY-MM-DD')
    allowed = {'namaz', 'daily', 'weekly', 'onetime', 'tasks'}
    if set(req.habits) - allowed or any(
        len(items) > 200 or any(len(key) > 120 for key in items)
        for items in req.habits.values()
    ):
        raise HTTPException(400, 'Некорректные отметки трекера')
    # One SQL upsert: merge individual keys under the row lock, including false
    # tombstones. Concurrent edits to different habits cannot erase each other.
    merges = ', '.join(
        "'%s', COALESCE(tracker_records.habits->'%s', '{}'::jsonb) || COALESCE(EXCLUDED.habits->'%s', '{}'::jsonb)"
        % (bucket, bucket, bucket) for bucket in sorted(allowed)
    )
    async with db_pool.acquire() as conn:
        habits = await conn.fetchval(
            f'''INSERT INTO tracker_records (user_id, date, habits, updated_at)
               VALUES ($1,$2,$3,$4)
               ON CONFLICT ON CONSTRAINT uq_tracker_day DO UPDATE
               SET habits=tracker_records.habits || jsonb_build_object({merges}), updated_at=$4
               RETURNING habits''',
            tg_id, record_date, req.habits, datetime.utcnow()
        )
    return {'ok': True, 'habits': habits}

class MobileWheelReq(BaseModel):
    scores: dict

async def _load_latest_wheel(user_id: int) -> dict:
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        row = await conn.fetchrow(
            'SELECT scores, created_at FROM wheel_records WHERE user_id=$1 ORDER BY created_at DESC LIMIT 1',
            user_id
        )
    if not row:
        return {'scores': None, 'created_at': None}
    return {'scores': row['scores'], 'created_at': row['created_at'].isoformat()}

async def _save_wheel_record(user_id: int, scores: dict) -> None:
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        await conn.execute(
            'INSERT INTO wheel_records (user_id, scores, created_at) VALUES ($1,$2,$3)',
            user_id, scores, datetime.utcnow()
        )

@app.get('/mobile/wheel')
async def mobile_get_wheel(tg_id: int = Depends(verify_mobile_token)):
    """Последняя общая оценка «Колеса баланса» для PWA и приложений."""
    return await _load_latest_wheel(tg_id)

@app.post('/mobile/wheel')
async def mobile_save_wheel(req: MobileWheelReq, tg_id: int = Depends(verify_mobile_token)):
    await _save_wheel_record(tg_id, req.scores)
    return {'ok': True}

class MobileMuhasabaReq(BaseModel):
    answers: List[Dict[str, str]]  # [{q, a}, ...]

@app.post('/mobile/muhasaba')
async def mobile_save_muhasaba(req: MobileMuhasabaReq, tg_id: int = Depends(verify_mobile_token)):
    """Тот же вечерний самоотчёт (мухасаба), что и в боте — 3 вопроса, сохраняются
    в ту же таблицу muhasaba_logs, поэтому куратор видит записи независимо от того,
    ответил ученик в боте или в приложении."""
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        await conn.execute(
            'INSERT INTO muhasaba_logs (user_id, answers, created_at) VALUES ($1,$2,$3)',
            tg_id, req.answers, datetime.utcnow()
        )

    def _answer_for(keyword: str) -> str:
        return next((a.get('a', '') for a in req.answers if keyword in a.get('q', '').lower()), '')

    q1 = _answer_for('получилось')
    q2 = _answer_for('тяжело')
    q3 = _answer_for('иначе') or _answer_for('сделаю')
    try:
        reflection = await ask_jarwas_muhasaba(q1, q2, q3)
    except Exception:
        reflection = 'МашаАллах! Мухасаба записана. Каждый раз когда ты останавливаешься и честно смотришь на себя — ты растёшь. 🌿'
    return {'ok': True, 'reflection': reflection}

@app.get('/mobile/muhasaba/streak')
async def mobile_muhasaba_streak(tg_id: int = Depends(verify_mobile_token)):
    """Стрик считается напрямую по датам записей в muhasaba_logs (устойчив к тому,
    что запись могла прийти из бота или из приложения), а не по отдельному счётчику.

    Стрик-щит: один пропущенный день на каждые 7 дней подряд не обнуляет стрик —
    так же, как streak freeze в Duolingo. Цель — не наказывать за единичный
    человеческий срыв, но и не давать пропускать бесконечно."""
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        rows = await conn.fetch(
            "SELECT DISTINCT created_at::date AS d FROM muhasaba_logs WHERE user_id=$1 ORDER BY d DESC LIMIT 60",
            tg_id
        )
    dates_set = {r['d'] for r in rows}
    today = datetime.utcnow().date()
    done_today = today in dates_set

    streak = 0
    shields_available = 1
    days_since_shield_reset = 0
    cursor = today if done_today else today - timedelta(days=1)
    for _ in range(60):
        if cursor in dates_set:
            streak += 1
            days_since_shield_reset += 1
            if days_since_shield_reset >= 7:
                shields_available = 1
                days_since_shield_reset = 0
            cursor -= timedelta(days=1)
        elif shields_available > 0 and cursor < today:
            shields_available -= 1
            days_since_shield_reset = 0
            cursor -= timedelta(days=1)
        else:
            break
    return {'streak': streak, 'done_today': done_today}

class PushRegisterReq(BaseModel):
    expo_token: str
    platform: str

@app.post('/push/register')
async def push_register(req: PushRegisterReq, tg_id: int = Depends(verify_mobile_token)):
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        await conn.execute(
            '''INSERT INTO push_tokens (user_id, expo_token, platform, updated_at)
               VALUES ($1,$2,$3,$4)
               ON CONFLICT (user_id) DO UPDATE SET expo_token=$2, platform=$3, updated_at=$4''',
            tg_id, req.expo_token, req.platform, datetime.utcnow()
        )
    return {'ok': True}

# ── Mini App read-only sync ─────────────────────────────────────────────────
# The Mini App reads participant progress and the balance wheel from the same
# bot_v2 tables as PWA/native clients. Tracker and muhasaba keep their existing
# Telegram flows.

BOT_TOKEN = os.environ.get('BOT_TOKEN', '').strip()
MINIAPP_LEVEL_OFFSET = {'А': 0, 'Б': 6, 'В': 14, 'Г': 22}

def _verify_telegram_init_data(init_data: str) -> Optional[dict]:
    """Validates the initData string a Telegram Mini App gets from window.Telegram.WebApp,
    per https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app"""
    if not BOT_TOKEN or not init_data:
        return None
    try:
        parsed = dict(parse_qsl(init_data, strict_parsing=True))
    except ValueError:
        return None
    received_hash = parsed.pop('hash', None)
    if not received_hash:
        return None
    data_check_string = '\n'.join(f'{k}={v}' for k, v in sorted(parsed.items()))
    secret_key = hmac.new(b'WebAppData', BOT_TOKEN.encode(), hashlib.sha256).digest()
    computed_hash = hmac.new(secret_key, data_check_string.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(computed_hash, received_hash):
        return None
    return parsed

@app.get('/miniapp/token-check')
async def miniapp_token_check():
    """Диагностика: какому боту принадлежит BOT_TOKEN из переменных окружения.
    Возвращает только username бота (сам токен не раскрывается) — чтобы сверить,
    что в Amvera вставлен токен именно @iqbaraka_bot, а не другого бота."""
    if not BOT_TOKEN:
        return {'ok': False, 'reason': 'BOT_TOKEN не задан'}
    import urllib.request
    def _get_me():
        with urllib.request.urlopen(
            f'https://api.telegram.org/bot{BOT_TOKEN}/getMe', timeout=10
        ) as resp:
            return json.loads(resp.read().decode())
    try:
        import asyncio
        data = await asyncio.to_thread(_get_me)
    except Exception as e:
        return {'ok': False, 'reason': f'getMe failed: {type(e).__name__}'}
    if not data.get('ok'):
        return {'ok': False, 'reason': 'токен отвергнут Telegram (невалидный)'}
    return {'ok': True, 'bot_username': data['result'].get('username')}

class MiniappParticipantReq(BaseModel):
    init_data: str

def _miniapp_user_id(init_data: str) -> int:
    parsed = _verify_telegram_init_data(init_data)
    if not parsed:
        raise HTTPException(401, 'Недействительные данные Telegram')
    try:
        tg_user = json.loads(parsed.get('user', '{}'))
        return int(tg_user['id'])
    except (KeyError, ValueError, json.JSONDecodeError):
        raise HTTPException(400, 'Нет данных пользователя Telegram')

@app.post('/mobile/auth/telegram-webapp')
async def mobile_telegram_webapp_auth(req: MiniappParticipantReq):
    """Authorize the Expo PWA when it is opened as a Telegram WebApp.

    The lower Telegram keyboard opens /pwa/ in Telegram's isolated WebView, so
    the browser's localStorage token is not available there. This endpoint
    validates Telegram initData and issues the same mobile JWT used by the
    existing /mobile/* API, without creating a shadow PWA account.
    """
    tg_id = _miniapp_user_id(req.init_data)
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        user = await conn.fetchrow('SELECT id FROM users WHERE id=$1', tg_id)
        if not user:
            return _registration_required()
        participant = await conn.fetchrow(
            'SELECT id FROM participants WHERE user_id=$1',
            tg_id,
        )
        if not participant:
            raise HTTPException(403, 'Программа ещё не активирована куратором')
    return {'status': 'ok', 'access_token': make_mobile_token(tg_id), 'token_type': 'bearer'}

@app.post('/miniapp/participant')
async def miniapp_participant(req: MiniappParticipantReq):
    tg_id = _miniapp_user_id(req.init_data)
    if not db_pool:
        raise HTTPException(500, 'База данных не подключена')
    async with db_pool.acquire() as conn:
        p = await _current_program(conn, tg_id)
    if not p:
        return {'found': False, 'active': False}
    return {
        'found': True,
        'active': p['is_active'],
        'level': p['level'],
        'week': p['week'],
        'vakt_level': p['vakt_level'],
        'global_week': MINIAPP_LEVEL_OFFSET.get(p['level'], 0) + p['week'],
    }

class MiniappWheelReq(BaseModel):
    init_data: str

class MiniappWheelSaveReq(MiniappWheelReq):
    scores: dict

@app.post('/miniapp/wheel')
async def miniapp_get_wheel(req: MiniappWheelReq):
    """Return the same latest wheel record used by PWA and native apps."""
    return await _load_latest_wheel(_miniapp_user_id(req.init_data))

@app.post('/miniapp/wheel/save')
async def miniapp_save_wheel(req: MiniappWheelSaveReq):
    await _save_wheel_record(_miniapp_user_id(req.init_data), req.scores)
    return {'ok': True}
