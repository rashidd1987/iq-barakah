"""Register a Telegram identity only. Enrollment remains a curator action."""
import asyncio
import logging
import re

import aiohttp
from sqlalchemy.dialects.postgresql import insert

from bot_v2.db.engine import get_session_factory
from bot_v2.db.models import User
from bot_v2.services.i18n import normalize_lang

log = logging.getLogger(__name__)
EXPIRED = "Ссылка устарела. Вернитесь в IQ Barakah и снова нажмите «Войти через Telegram»."
RETRY = "Не удалось передать запрос. Вернитесь в IQ Barakah и повторите попытку."


async def confirm_pwa_request(user, session_id: str, config) -> str:
    if not re.fullmatch(r"[A-Za-z0-9_-]{22}", session_id):
        return EXPIRED

    name = user.full_name or user.first_name or "Участник"
    try:
        # The handler's outer transaction commits after the Telegram reply. The
        # polling client must be able to see this row BEFORE the API confirms.
        async with get_session_factory().begin() as db:
            await db.execute(
                insert(User).values(
                    id=user.id, name=name, username=user.username,
                    language_code=normalize_lang(user.language_code),
                ).on_conflict_do_nothing(index_elements=[User.id])
            )

        async with aiohttp.ClientSession() as http:
            async with http.post(
                f"{config.pwa_api_url}/auth/tg-confirm",
                json={"session_id": session_id, "tg_id": user.id, "tg_name": name,
                      "secret": config.pwa_bot_secret},
                timeout=aiohttp.ClientTimeout(total=10),
            ) as response:
                if response.status in (404, 409, 410):
                    return EXPIRED
                if response.status != 200:
                    log.warning("PWA confirmation failed: HTTP %s", response.status)
                    return RETRY
                result = await response.json()
        if result.get("ok") is not True:
            return RETRY
        if result.get("awaiting_activation") is True:
            return ("Ваш аккаунт зарегистрирован в IQ Barakah. Доступ к программе откроет куратор. "
                    "Вернитесь в приложение, чтобы проверить статус.")
        return ("Telegram-аккаунт подтверждён. Вернитесь в IQ Barakah. "
                "Приложение проверит доступ к программе.")
    except (asyncio.TimeoutError, aiohttp.ClientError):
        log.warning("PWA confirmation unavailable")
        return RETRY
    except Exception as error:
        log.error("PWA registration failed: %s", type(error).__name__)
        return RETRY
