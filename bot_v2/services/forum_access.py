"""Forum entry and read-only projection of previously misassigned seasons."""
from types import SimpleNamespace

from sqlalchemy import select, text

from bot_v2.db.models import Participant, User
from bot_v2.db.repositories import ParticipantRepo, SettingsRepo
from iqb_shared.forum_access import ACCESS_SQL, START_CREDITS_SQL, start_position


async def forum_status(session, uid):
    return (await session.execute(text(ACCESS_SQL), {"uid": uid})).mappings().one()


async def student_view(session, participant, status=None):
    """Keep the original season and its progress intact until a paid upgrade."""
    if participant is None or participant.level == "А":
        return participant
    uid = participant.user_id
    if status is None:
        status = await forum_status(session, uid)
    if not status["forum"] or status["paid_path"]:
        return participant
    credits = (await session.execute(text(START_CREDITS_SQL), {"uid": uid})).mappings()
    return SimpleNamespace(
        id=participant.id, user_id=uid, vakt_level=participant.vakt_level,
        activated_at=participant.activated_at, **start_position(credits, participant.is_active)
    )


async def lock_user(session, uid):
    # Also works before the first participant row exists. Serializes entry with payment.
    await session.execute(select(User.id).where(User.id == uid).with_for_update(key_share=True))


async def current_row(session, uid):
    return await session.scalar(select(Participant).where(Participant.user_id == uid)
                                .order_by(Participant.is_active.desc(), Participant.id.desc())
                                .limit(1).with_for_update().execution_options(populate_existing=True))


async def finish_forum_diagnostic(call, session, skill, config):
    """Returns False for unrelated offers. Repeated diagnostics never restart a course."""
    from bot_v2.handlers.program import send_weekly_lesson

    uid = call.from_user.id
    await lock_user(session, uid)
    status = await forum_status(session, uid)
    if not status["forum"]:
        return False
    settings = SettingsRepo(session)
    if await settings.get(f"gift_pending:{uid}") == "1":
        await settings.set(f"gift_pending:{uid}", "")
    row = await current_row(session, uid)
    if row is None and not status["paid_path"]:
        row = await ParticipantRepo(session).activate(uid, level="А", week=1, vakt_level=skill)
    current = await student_view(session, row, status)
    if not current or not current.is_active:
        if current and current.level == "А" and current.graduated_at and not status["paid_path"]:
            await offer_path(call.message)
        else:
            await call.message.answer("Диагностика завершена. Доступ к программе не изменился.")
        return True
    if current.level == "А" and not status["paid_path"]:
        await call.message.answer(
            f"Вам бесплатно доступны 6 шагов «Старта». Сейчас шаг {current.week} из 6. "
            "После каждого шага пройдите тест. Продолжение доступно после оплаты «Пути»."
        )
    else:
        await call.message.answer("Диагностика завершена. Продолжайте с текущего шага.")
    await send_weekly_lesson(call.bot, uid, current, session, config)
    return True


async def offer_path(message):
    from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup

    await message.answer(
        "Вы завершили все 6 шагов «Старта». Чтобы открыть шаг 7, оплатите «Путь».",
        reply_markup=InlineKeyboardMarkup(inline_keyboard=[[
            InlineKeyboardButton(text="Тарифы", callback_data="show_tariffs")
        ]]),
    )


async def apply_purchase(session, uid, level):
    """Use only after validating the purchase and locking its payment row."""
    await lock_user(session, uid)
    current = await current_row(session, uid)
    if current and (await forum_status(session, uid))["forum"]:
        if level == "А" or (current.level == level and current.is_active):
            return current
    return await ParticipantRepo(session).activate(uid, level=level, week=1)
