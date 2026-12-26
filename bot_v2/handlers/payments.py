"""Платежи — прямая оплата через ЮKassa API."""
import logging

from aiogram import Router, F
from aiogram.types import (
    CallbackQuery, Message,
    InlineKeyboardMarkup, InlineKeyboardButton,
)
from sqlalchemy.ext.asyncio import AsyncSession

from bot_v2.config import Config
from bot_v2.db.repositories import PaymentRepo, ParticipantRepo, UserRepo
from bot_v2.keyboards import kb_tariffs, kb_tariff_detail, kb_curator_notify
from bot_v2.services.i18n import t
from bot_v2.services.mizan_os import notify_mizan_payment
from bot_v2.services.program import get_tariff, get_tariff_view
from bot_v2.services.yookassa_svc import create_payment

logger = logging.getLogger(__name__)

TARIFF_LEVEL_MAP = {
    "vakt":     "А",
    "s1_month": "Б",
    "s1_full":  "Б",
    "s3_full":  "Б",
}

router = Router(name="payments")


@router.callback_query(F.data == "show_tariffs")
async def cb_show_tariffs(call: CallbackQuery, session: AsyncSession):
    await call.answer()
    lang = await _user_lang(session, call.from_user.id)
    await call.message.edit_text(
        t(lang, "tariffs.title"), parse_mode="Markdown", reply_markup=kb_tariffs(lang)
    )


@router.callback_query(F.data.startswith("tariff:"))
async def cb_tariff_detail(call: CallbackQuery, session: AsyncSession):
    lang = await _user_lang(session, call.from_user.id)
    tariff_id = call.data.split(":")[1]
    tariff = get_tariff(tariff_id)
    if not tariff:
        await call.answer(t(lang, "tariffs.not_found"))
        return
    tariff_view = get_tariff_view(tariff_id, lang) or tariff
    await call.answer()
    text = f"*{tariff_view['name']}*\n_{tariff_view['desc']}_\n\n💰 {tariff['price']:,} ₽".replace(",", " ")
    await call.message.edit_text(text, parse_mode="Markdown", reply_markup=kb_tariff_detail(tariff_id, lang))


@router.callback_query(F.data.startswith("pay:"))
async def cb_pay(call: CallbackQuery, session: AsyncSession, config: Config):
    await call.answer()
    lang = await _user_lang(session, call.from_user.id)
    tariff_id = call.data.split(":")[1]
    logger.info("cb_pay: user=%s tariff=%s", call.from_user.id, tariff_id)

    tariff = get_tariff(tariff_id)
    if not tariff:
        logger.warning("cb_pay: tariff not found: %s", tariff_id)
        await call.message.answer(t(lang, "tariffs.not_found"))
        return

    # Защита от дублей — проверяем есть ли уже paid платёж по этому тарифу
    from sqlalchemy import select as _sa_select
    from bot_v2.db.models import Payment as _Payment
    existing = await session.scalar(
        _sa_select(_Payment).where(
            _Payment.user_id == call.from_user.id,
            _Payment.tariff_id == tariff_id,
            _Payment.status == "paid",
        )
    )
    if existing:
        logger.info("cb_pay: duplicate paid tariff %s for user %s", tariff_id, call.from_user.id)
        await call.answer("✅ Ты уже оплатил этот тариф!", show_alert=True)
        return

    if tariff_id in ("jamaat", "leader"):
        tariff_view = get_tariff_view(tariff_id, lang) or tariff
        user = await UserRepo(session).get(call.from_user.id)
        name = user.name if user else str(call.from_user.id)
        username = user.username if user and user.username else None
        from bot_v2.keyboards.inline import kb_curator_contact
        # Уведомляем куратора
        for curator_id in config.curator_ids:
            try:
                await call.bot.send_message(
                    chat_id=curator_id,
                    text=(
                        f"📩 *Запрос на {tariff_view['name']}*\n\n"
                        f"👤 {name} (`{call.from_user.id}`)\n"
                        f"📦 {tariff_view['name']}\n\n"
                        f"Свяжись с участником для обсуждения условий."
                    ),
                    parse_mode="Markdown",
                    reply_markup=kb_curator_contact(call.from_user.id, username),
                )
            except Exception:
                pass
        await call.message.answer(
            f"✅ Твой запрос на *{tariff_view['name']}* отправлен!\n\n"
            f"Куратор свяжется с тобой в ближайшее время. 🌿",
            parse_mode="Markdown",
        )
        return

    logger.info("cb_pay: shop_id=%s secret_set=%s", config.yookassa_shop_id, bool(config.yookassa_secret_key))
    if not config.yookassa_shop_id or not config.yookassa_secret_key:
        logger.error("cb_pay: YooKassa credentials missing!")
        await call.message.answer("⚠️ Оплата временно недоступна. Напишите куратору: @iqbarakah")
        return

    user_id = call.from_user.id
    user = await UserRepo(session).get(user_id)
    tariff_view = get_tariff_view(tariff_id, lang) or tariff

    # Проверяем скидку 999₽ после Кораблика (24 часа)
    import time as _time
    from bot_v2.db.repositories import SettingsRepo
    price = tariff["price"]
    discount_active = False
    if tariff_id == "vakt":
        offer_val = await SettingsRepo(session).get(f"korablik_offer:{user_id}")
        if offer_val:
            try:
                if int(offer_val) > int(_time.time()):
                    price = 999
                    discount_active = True
            except ValueError:
                pass

    # Проверяем скидку 3500₽ после IQ Barakah Старт (48 часов, потом 5000₽)
    if tariff_id == "s1_month":
        s1_offer_val = await SettingsRepo(session).get(f"s1_offer_at:{user_id}")
        if s1_offer_val:
            try:
                if int(s1_offer_val) > int(_time.time()):
                    price = 3_500
                else:
                    price = 5_000
            except ValueError:
                price = 5_000
        else:
            price = 5_000

    logger.info("cb_pay: creating payment tariff=%s price=%s user=%s", tariff_id, price, user_id)
    payment = await create_payment(
        shop_id=config.yookassa_shop_id,
        secret_key=config.yookassa_secret_key,
        amount=price,
        description=f"{tariff_view['name']} — IQ Barakah",
        return_url="https://t.me/iqbaraka_bot",
        metadata={"tariff_id": tariff_id, "user_id": str(user_id)},
    )
    logger.info("cb_pay: payment result=%s", payment)

    if not payment or payment.get("error"):
        err_detail = payment.get("detail", {}) if payment else {}
        err_code = err_detail.get("code", "unknown")
        err_desc = err_detail.get("description", "нет описания")
        err_http = payment.get("status_code", "?") if payment else "?"
        await call.message.answer(
            f"⚠️ Ошибка ЮKassa [{err_http}]: `{err_code}`\n_{err_desc}_",
            parse_mode="Markdown"
        )
        return

    # Записываем pending-платёж
    await PaymentRepo(session).create(
        user_id=user_id,
        tariff_id=tariff_id,
        amount=price,
        yoo_payment_id=payment["id"],
    )

    name = user.name if user else "участник"
    price_str = f"{price:,}".replace(",", " ")
    discount_line = f"🎁 Специальная цена за прохождение диагностики — действует 3 часа!\n\n" if discount_active else ""
    old_price_line = f"~~1 500 ₽~~ → " if discount_active else ""
    text = (
        f"💳 {tariff_view['name']}\n\n"
        f"{discount_line}"
        f"💰 Сумма: {old_price_line}{price_str} ₽\n\n"
        f"Нажми кнопку ниже — оплати на сайте ЮKassa.\n"
        f"После оплаты нажми «✅ Я оплатил» — урок придёт сразу 🌱"
    )

    kb = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="💳 Перейти к оплате", url=payment["confirmation_url"])],
        [InlineKeyboardButton(text="✅ Я оплатил", callback_data=f"check_pay:{tariff_id}:{payment['id']}")],
        [InlineKeyboardButton(text="◀️ Назад", callback_data="show_tariffs")],
    ])
    logger.info("Sending payment message to user %s, payment_id=%s", call.from_user.id, payment["id"])
    try:
        await call.message.answer(text, reply_markup=kb)
    except Exception as e:
        logger.error("Failed to send payment message: %s", e)
        await call.message.answer(f"✅ Платёж создан! Перейди по ссылке: {payment['confirmation_url']}")

    # Уведомляем куратора о заказе
    for curator_id in config.curator_ids:
        try:
            await call.bot.send_message(
                chat_id=curator_id,
                text=(
                    f"🔔 *Новый заказ*\n\n"
                    f"👤 {name} (`{user_id}`)\n"
                    f"📦 {tariff['name']} · {tariff['price']:,} ₽\n"
                    f"🆔 `{payment['id']}`"
                ).replace(",", " "),
                parse_mode="Markdown",
                reply_markup=kb_curator_notify(user_id, tariff_id, user.username if user and user.username else None),
            )
        except Exception:
            pass


@router.callback_query(F.data.startswith("check_pay:"))
async def cb_check_payment(call: CallbackQuery, session: AsyncSession, config: Config):
    """Пользователь нажал «✅ Я оплатил» — проверяем статус в ЮKassa прямо сейчас."""
    await call.answer("Проверяю платёж...", show_alert=False)
    lang = await _user_lang(session, call.from_user.id)

    parts = call.data.split(":")
    if len(parts) < 3:
        await call.message.answer("❌ Ошибка. Попробуйте снова.")
        return

    tariff_id = parts[1]
    payment_id = parts[2]

    if not config.yookassa_shop_id or not config.yookassa_secret_key:
        await call.answer("⚠️ Проверка временно недоступна. Подождите 2 минуты.", show_alert=True)
        return

    from bot_v2.services.yookassa_svc import get_payment_status
    from bot_v2.db.repositories import PaymentRepo, ParticipantRepo
    from bot_v2.services.program import get_tariff_view
    from bot_v2.handlers.program import send_weekly_lesson
    import datetime as _dt
    from datetime import timezone

    status = await get_payment_status(config.yookassa_shop_id, config.yookassa_secret_key, payment_id)

    if status == "succeeded":
        tariff = get_tariff(tariff_id)
        tariff_view = get_tariff_view(tariff_id, lang) or tariff
        tariff_name = tariff_view["name"] if tariff_view else tariff_id
        level = TARIFF_LEVEL_MAP.get(tariff_id)

        # SELECT FOR UPDATE — блокируем строку чтобы concurrent клики не дали двойную активацию
        pay_repo = PaymentRepo(session)
        db_pay = await pay_repo.get_by_yoo_id_for_update(payment_id)

        if (not db_pay or db_pay.user_id != call.from_user.id or db_pay.tariff_id != tariff_id
                or db_pay.status not in ("pending", "paid")):
            await call.answer("Платёж не найден для этого аккаунта и тарифа.", show_alert=True)
            return
        if db_pay.status == "paid":
            user = await UserRepo(session).get(call.from_user.id)
            name = user.name if user else str(call.from_user.id)
            username = user.username if user and user.username else call.from_user.username or ""
            await notify_mizan_payment(
                config,
                payment_id=payment_id,
                telegram_user_id=call.from_user.id,
                amount=db_pay.amount,
                tariff_id=tariff_id,
                product_name=tariff_name,
                customer_name=name,
                telegram_username=username,
                participant_activated=bool(level),
                paid_at=db_pay.paid_at,
            )
            await call.answer("✅ Оплата уже подтверждена! Проверьте сообщения выше.", show_alert=True)
            return

        # Помечаем оплаченным
        if db_pay:
            db_pay.status = "paid"
            db_pay.paid_at = _dt.datetime.now(timezone.utc)
            await session.flush()

            # Начисляем Баракаты рефереру
            from bot_v2.services.barakah import accrue_referral_barakah
            referrer_id = await accrue_referral_barakah(session, db_pay)
            if referrer_id:
                barakah_amount = round(db_pay.amount * 10 / 100)
                try:
                    await call.bot.send_message(
                        referrer_id,
                        f"🎁 *+{barakah_amount} Баракатов!*\n\n"
                        f"Твой друг оплатил программу.\n"
                        f"10% от его оплаты ({db_pay.amount}₽) зачислены тебе.\n\n"
                        f"Посмотреть баланс: /balance",
                        parse_mode="Markdown",
                    )
                except Exception:
                    pass

        if level:
            from bot_v2.services.forum_access import apply_purchase
            participant = await apply_purchase(session, call.from_user.id, level)
            await session.flush()

        if tariff_id == "forum_27_06":
            await call.message.edit_text(
                f"✅ *Оплата подтверждена!*\n\n"
                f"📦 {tariff_name}\n\n"
                f"🌿 Отправляю билет...",
                parse_mode="Markdown",
            )
            from bot_v2.services.forum_materials import send_forum_materials
            await send_forum_materials(call.bot, call.from_user.id, session)
        else:
            await call.message.edit_text(
                f"✅ *Оплата подтверждена!*\n\n"
                f"📦 {tariff_name}\n\n"
                f"🌿 _Баракат в каждом шаге_\n\n"
                f"Сейчас пришлю первый урок...",
                parse_mode="Markdown",
            )
            if level:
                try:
                    await send_weekly_lesson(call.bot, call.from_user.id, participant, session, config)
                except Exception as e:
                    logger.warning("send_weekly_lesson after check_pay: %s", e)

        # Уведомляем кураторов
        user = await UserRepo(session).get(call.from_user.id)
        name = user.name if user else str(call.from_user.id)
        username = user.username if user and user.username else call.from_user.username or ""
        await notify_mizan_payment(
            config,
            payment_id=payment_id,
            telegram_user_id=call.from_user.id,
            amount=db_pay.amount if db_pay else (tariff["price"] if tariff else 0),
            tariff_id=tariff_id,
            product_name=tariff_name,
            customer_name=name,
            telegram_username=username,
            participant_activated=bool(level),
            paid_at=db_pay.paid_at if db_pay else None,
        )
        for curator_id in config.curator_ids:
            try:
                await call.bot.send_message(
                    chat_id=curator_id,
                    text=(
                        f"✅ *Оплата подтверждена*\n\n"
                        f"👤 {name} (`{call.from_user.id}`)\n"
                        f"📦 {tariff_name}\n"
                        f"🆔 `{payment_id}`"
                    ),
                    parse_mode="Markdown",
                )
            except Exception:
                pass

    elif status == "canceled":
        await call.message.edit_text(
            "❌ Платёж отменён.\n\nПопробуйте оплатить снова.",
            reply_markup=InlineKeyboardMarkup([[
                InlineKeyboardButton(text="💳 Попробовать снова", callback_data=f"pay:{tariff_id}"),
            ]]),
        )
    else:
        # pending — ещё не оплачен
        await call.answer(
            "⏳ Платёж ещё не завершён.\n\nОплатите на сайте ЮKassa и нажмите снова.",
            show_alert=True,
        )


@router.callback_query(F.data == "contact_curator")
async def cb_contact_curator(call: CallbackQuery, session: AsyncSession, config: Config):
    """Пользователь хочет поговорить с куратором — из апсейла или других мест."""
    await call.answer()
    user = await UserRepo(session).get(call.from_user.id)
    name = user.name if user else call.from_user.full_name

    curator_id = config.curator_ids[0] if config.curator_ids else None
    write_btn = (
        [[InlineKeyboardButton(text="✍️ Написать куратору", url=f"tg://user?id={curator_id}")]]
        if curator_id else []
    )
    await call.message.answer(
        "💬 Напиши куратору — ответим в течение часа.",
        reply_markup=InlineKeyboardMarkup(inline_keyboard=write_btn + [
            [InlineKeyboardButton(text="🎓 Все тарифы", callback_data="show_tariffs")],
        ])
    )

    # Уведомляем куратора
    user = await UserRepo(session).get(call.from_user.id)
    username = user.username if user and user.username else None
    open_btn = InlineKeyboardButton(
        text="✍️ Написать",
        url=f"tg://user?id={call.from_user.id}" if not username else f"https://t.me/{username}",
    )
    for curator_id in config.curator_ids:
        try:
            await call.bot.send_message(
                chat_id=curator_id,
                text=(
                    f"💬 *Запрос на контакт с куратором*\n\n"
                    f"👤 {name} (`{call.from_user.id}`)\n"
                    f"Нажал «Поговорить с куратором» в боте."
                ),
                parse_mode="Markdown",
                reply_markup=InlineKeyboardMarkup(inline_keyboard=[[open_btn]]),
            )
        except Exception:
            pass


async def _user_lang(session: AsyncSession, user_id: int) -> str:
    user = await UserRepo(session).get(user_id)
    return user.language_code if user else "ru"
