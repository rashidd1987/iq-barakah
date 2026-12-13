"""Telegram transport is local. Run only with a disposable IQB_TEST_PG_DSN."""
import asyncio
from contextlib import asynccontextmanager
import hashlib
import hmac
import importlib.util
import json
import os
from pathlib import Path
import secrets
import time
from types import SimpleNamespace
import unittest
from unittest.mock import AsyncMock, patch
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[2]


@unittest.skipUnless(os.getenv('IQB_TEST_PG_DSN'), 'Disposable PostgreSQL required')
class RegistrationTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        import asyncpg
        import httpx
        from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
        from ACTIVE.pwa_api.tests.test_program_progress_postgres import api
        from bot_v2.db.base import Base
        from bot_v2.db.engine import _PWA_SUPPORT_TABLES
        from bot_v2.services import pwa_login

        spec = importlib.util.spec_from_file_location('registration_start', ROOT/'bot_v2/handlers/start.py')
        self.bot = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.bot)
        self.api = api
        dsn = os.environ['IQB_TEST_PG_DSN']
        schema = 'qa_registration_' + secrets.token_hex(8)
        admin = await asyncpg.connect(dsn)
        self.addAsyncCleanup(admin.close)
        await admin.execute('CREATE SCHEMA '+schema)
        self.addAsyncCleanup(admin.execute, 'DROP SCHEMA '+schema+' CASCADE')
        settings = {'search_path': schema}
        async def connect():
            return await asyncpg.connect(dsn, server_settings=settings)
        engine = create_async_engine('postgresql+asyncpg://', async_creator=connect)
        self.addAsyncCleanup(engine.dispose)
        async with engine.begin() as connection:
            await connection.run_sync(Base.metadata.create_all)
        self.session = async_sessionmaker(engine, expire_on_commit=False)
        self.pool = await asyncpg.create_pool(dsn, min_size=1, max_size=8,
            server_settings=settings, init=api._init_connection)
        self.addAsyncCleanup(self.pool.close)
        for stmt in _PWA_SUPPORT_TABLES:
            if 'pwa_tg_sessions (' in stmt or 'pwa_users (' in stmt:
                await self.pool.execute(stmt)
        self.enterContext(patch.multiple(api, db_pool=self.pool, BOT_SECRET=secrets.token_hex(),
            BOT_TOKEN=secrets.token_hex(), SECRET=secrets.token_hex()))
        api._rate_store.clear()
        self.client = httpx.AsyncClient(transport=httpx.ASGITransport(app=api.app),
            base_url='http://test.invalid', trust_env=False)
        self.addAsyncCleanup(self.client.aclose)
        self.user = SimpleNamespace(id=90000000001, full_name='Test', first_name='Test',
            username='guest_fixture', language_code='ru')
        self.config = SimpleNamespace(pwa_api_url='http://test.invalid', pwa_bot_secret=api.BOT_SECRET)
        self.enterContext(patch.object(pwa_login, 'get_session_factory', return_value=self.session))

        @asynccontextmanager
        async def local_post(url, json, timeout):
            self.assertEqual(url, 'http://test.invalid/auth/tg-confirm')
            # The new identity must already be visible to a different connection.
            self.assertTrue(await self.pool.fetchval('SELECT EXISTS (SELECT 1 FROM users WHERE id=$1)', json['tg_id']))
            response = await self.client.post('/auth/tg-confirm', json=json)
            async def body():
                return response.json()
            yield SimpleNamespace(status=response.status_code, json=body)

        @asynccontextmanager
        async def local_http():
            yield SimpleNamespace(post=local_post)

        self.enterContext(patch.object(pwa_login.aiohttp, 'ClientSession', local_http))

    async def new_session(self):
        result = await self.client.post('/mobile/auth/tg-init')
        self.assertEqual(result.status_code, 200)
        return result.json()['session_id']

    async def poll(self, sid):
        return await self.client.get('/mobile/auth/tg-check', params={'session_id':sid})

    async def webapp(self):
        data = {'auth_date':str(int(time.time())), 'user':json.dumps({'id':self.user.id})}
        text = '\n'.join(f'{k}={v}' for k,v in sorted(data.items()))
        key = hmac.new(b'WebAppData', self.api.BOT_TOKEN.encode(), hashlib.sha256).digest()
        data['hash'] = hmac.new(key, text.encode(), hashlib.sha256).hexdigest()
        return await self.client.post('/mobile/auth/telegram-webapp', json={'init_data':urlencode(data)})

    async def start(self, sid):
        msg = SimpleNamespace(from_user=self.user, text='/start pwa_'+sid, answer=AsyncMock())
        async with self.session.begin() as session:
            await self.bot.cmd_start(msg, session, self.config, SimpleNamespace(clear=AsyncMock()))
        msg.answer.assert_awaited_once()
        return msg.answer.await_args.args[0]

    async def test_guest_registration_wait_activation_and_repeat(self):
        self.assertEqual(await self.pool.fetchval('SELECT COUNT(*) FROM users'), 0)
        missing = await self.webapp()
        self.assertEqual(missing.status_code,404)
        self.assertEqual(missing.json()['code'],'registration_required')
        self.assertNotIn('access_token',missing.json())
        sid = await self.new_session()
        self.assertEqual((await self.poll(sid)).json(),{'status':'pending'})
        replies = await asyncio.gather(*(self.start(sid) for _ in range(5)))
        for text in replies:
            self.assertIn('куратор', text)
            self.assertNotIn('Вы вошли',text)
        self.assertEqual(await self.pool.fetchval('SELECT COUNT(*) FROM users'),1)
        self.assertEqual(await self.pool.fetchval('SELECT COUNT(*) FROM participants'),0)
        for denial in (await self.poll(sid), await self.webapp()):
            self.assertEqual(denial.status_code,403)
            self.assertNotIn('access_token',denial.json())
        self.assertIn((await self.client.get('/mobile/profile')).status_code,(401,403))
        # Only the test fixture acts as curator.
        await self.pool.execute("INSERT INTO participants(user_id,level,week,is_active) VALUES($1,'А',1,true)",self.user.id)
        for active in (True, False):
            await self.pool.execute('UPDATE participants SET is_active=$1 WHERE user_id=$2',active,self.user.id)
            sid = await self.new_session()
            self.assertIn('проверит доступ',await self.start(sid))
            for response in (await self.poll(sid), await self.webapp()):
                self.assertEqual(response.status_code,200)
                profile=await self.client.get('/mobile/profile',headers={'Authorization':'Bearer '+response.json()['access_token']})
                self.assertEqual(profile.status_code,200)
                program=profile.json()['program']
                self.assertEqual((program['week'],program['weeks_completed'],program['is_active']),(1,0,active))
        for table in ('pwa_users','bot_payments','tracker_records','task_completions','week_acks'):
            self.assertEqual(await self.pool.fetchval('SELECT COUNT(*) FROM '+table),0,table)

    async def test_unknown_expired_and_conflicting_requests(self):
        missing=await self.poll('not-a-session')
        self.assertEqual(missing.status_code,404)
        self.assertNotIn('code',missing.json())
        sid=await self.new_session()
        async def confirm(uid, secret):
            return await self.client.post('/auth/tg-confirm',json={'session_id':sid,
                'tg_id':uid,'tg_name':'QA','secret':secret})
        self.assertEqual((await confirm(self.user.id,'wrong')).status_code,403)
        first,second=await asyncio.gather(*(confirm(uid,self.api.BOT_SECRET) for uid in (self.user.id,self.user.id+1)))
        self.assertEqual(sorted([first.status_code,second.status_code]),[200,410])
        self.assertEqual((await self.poll(sid)).json()['code'],'registration_required')
        sid=await self.new_session()
        await self.pool.execute("UPDATE pwa_tg_sessions SET created_at=created_at-interval '11 minutes' WHERE session_id=$1",sid)
        self.assertIn('устарела',await self.start(sid))
        self.assertEqual((await self.poll(sid)).status_code,410)
        self.assertFalse(await self.pool.fetchval('SELECT confirmed FROM pwa_tg_sessions WHERE session_id=$1',sid))

    async def test_existing_student_keeps_step_history_and_unchecked_items(self):
        uid=self.user.id
        await self.pool.execute("INSERT INTO users(id,name) VALUES($1,'Student')",uid)
        await self.pool.execute("INSERT INTO participants(user_id,level,week,is_active) VALUES($1,'Б',2,true)",uid)
        await self.pool.execute("INSERT INTO week_acks(user_id,level,week) VALUES($1,'А',1)",uid)
        await self.pool.execute("INSERT INTO task_completions(user_id,level,week,task_index) VALUES($1,'А',1,0)",uid)
        await self.pool.execute('INSERT INTO tracker_records(user_id,date,habits) VALUES($1,CURRENT_DATE,$2)',
            uid,{'tasks':{'0':True,'1':False},'daily':{'quran':False}})
        async def snapshot():
            return [await self.pool.fetch('SELECT * FROM '+table+' ORDER BY id') for table in
                ('users','participants','week_acks','task_completions','tracker_records')]
        before=await snapshot()
        sid=await self.new_session()
        await self.start(sid)
        self.assertEqual((await self.poll(sid)).status_code,200)
        self.assertEqual(await snapshot(),before)
