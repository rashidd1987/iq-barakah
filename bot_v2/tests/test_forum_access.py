"""Real bot handlers with a disposable PostgreSQL schema and offline Telegram."""
import asyncio
import os
import unittest
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, patch
from uuid import uuid4


@unittest.skipUnless(os.getenv('IQB_TEST_PG_DSN'), 'Only run on disposable PostgreSQL')
class ForumAccess(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        import asyncpg
        from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
        from bot_v2.db.base import Base
        from bot_v2.db import models
        from bot_v2.handlers import korablik, start, program, payments, diagnostics, miniapp
        self.start, self.ship, self.program = start, korablik, program
        self.payments, self.old, self.mini = payments, diagnostics, miniapp
        dsn = os.environ['IQB_TEST_PG_DSN']
        schema = 'forum_fixture_' + uuid4().hex
        self.db = await asyncpg.connect(dsn)
        self.addAsyncCleanup(self.db.close)
        await self.db.execute('CREATE SCHEMA '+schema)
        self.addAsyncCleanup(self.db.execute, 'DROP SCHEMA '+schema+' CASCADE')
        await self.db.execute('SET search_path TO '+schema)
        self.engine = create_async_engine(dsn.replace('postgresql://','postgresql+asyncpg://'),
            connect_args={'server_settings': {'search_path': schema}})
        self.addAsyncCleanup(self.engine.dispose)
        async with self.engine.begin() as c:
            await c.run_sync(Base.metadata.create_all)
        self.factory = async_sessionmaker(self.engine, expire_on_commit=False)
        self.config = NS(curator_ids=[], miniapp_url='https://example.org/app', version='test',
                         yookassa_shop_id='fixture', yookassa_secret_key='offline')
        self.uid = 90001001

    def event(self, uid):
        user = NS(id=uid, first_name='QA', full_name='QA', language_code='ru', username=None)
        bot = NS(send_message=AsyncMock())
        msg = NS(chat=NS(type='private'), from_user=user, bot=bot, answer=AsyncMock(), edit_text=AsyncMock())
        return NS(message=msg, bot=bot, from_user=user, answer=AsyncMock())

    async def enter(self, uid, payload='forum2026'):
        call = self.event(uid)
        call.message.text = '/start ' + payload
        async with self.factory.begin() as session:
            await self.start.cmd_start(call.message, session, self.config, AsyncMock())
        return call

    async def diagnostic(self, uid, score):
        call = self.event(uid)
        state = AsyncMock()
        data = {}
        async def update(**kw):
            data.update(kw)
        state.get_data.return_value = data
        state.update_data.side_effect = update
        await self.ship.cb_korablik_start(call, state)
        async with self.factory.begin() as session:
            for i in range(7):
                call.data = f'kq_{i}_{score}'
                await self.ship.cb_korablik_answer(call, state, session, self.config)
        return call

    async def snapshot(self):
        return [await self.db.fetch('SELECT * FROM '+t+' ORDER BY id')
                for t in ('participants','week_acks','tracker_records','task_completions')]

    async def test_all_forum_origins_and_skills_only_get_start(self):
        for i, (origin,score,skill) in enumerate([
            ('forum2026',0,'I'), ('forum_return',2,'II'), ('forum2026',3,'III'), ('ticket',3,'III')]):
            uid = self.uid+i
            if origin == 'ticket':
                await self.db.execute("INSERT INTO users(id,name) VALUES($1,'QA')",uid)
                await self.db.execute("INSERT INTO bot_payments(user_id,tariff_id,status,amount) VALUES($1,'forum_27_06','paid',1500)",uid)
            else:
                await self.enter(uid, origin)
            self.assertFalse(await self.db.fetchval('SELECT count(*) FROM participants WHERE user_id=$1',uid))
            call = await self.diagnostic(uid,score)
            row = await self.db.fetchrow('SELECT level,week,vakt_level FROM participants WHERE user_id=$1',uid)
            self.assertEqual(tuple(row),('А',1,skill))
            text = call.bot.send_message.await_args.kwargs['text']
            self.assertIn('Старт',text)
            self.assertIn('из 6',text)
            self.assertNotIn('Сезон 1',text)

    async def test_repeats_are_safe_including_after_graduation(self):
        await self.enter(self.uid)
        await asyncio.gather(self.diagnostic(self.uid,3),self.diagnostic(self.uid,3))
        await self.db.execute("UPDATE participants SET week=4")
        await self.db.execute("INSERT INTO tracker_records(user_id,date,habits) VALUES($1,CURRENT_DATE,'{\"tasks\":{\"x\":true,\"y\":false}}')",self.uid)
        await self.db.execute("INSERT INTO week_acks(user_id,level,week) VALUES($1,'А',1)",self.uid)
        for graduated in (False,True):
            if graduated:
                await self.db.execute('UPDATE participants SET week=6,is_active=false,graduated_at=now()')
            before = await self.snapshot()
            await self.enter(self.uid,'forum_return')
            call = await self.diagnostic(self.uid,0)
            if graduated:
                call.bot.send_message.assert_not_awaited()
            async with self.factory.begin() as session:
                await self.ship.cb_free_lesson(call,session,self.config)
            self.assertEqual(before,await self.snapshot())

    async def test_migration_and_old_lesson_buttons_do_not_change_history(self):
        from bot_v2.db.engine import _ensure_compat_columns
        from bot_v2.db.repositories import ParticipantRepo
        from bot_v2.services.forum_access import student_view
        uid = self.uid
        await self.db.execute("INSERT INTO users(id,name) VALUES($1,'QA')",uid)
        await self.db.execute("INSERT INTO bot_settings(key,value) VALUES($1,'1')",f'forum2026:{uid}')
        await self.db.execute("INSERT INTO participants(user_id,level,week,is_active) VALUES($1,'В',2,true)",uid)
        await self.db.execute("INSERT INTO week_acks(user_id,level,week) VALUES($1,'А',1),($1,'В',1)",uid)
        before = await self.snapshot()
        await self.db.execute("ALTER TABLE users DROP COLUMN forum_start")
        async with self.engine.begin() as conn:
            await conn.run_sync(_ensure_compat_columns)
            await conn.run_sync(_ensure_compat_columns)
        call=self.event(uid)
        async with self.factory.begin() as session:
            p=await ParticipantRepo(session).get(uid)
            view=await student_view(session,p)
            self.assertEqual((view.level,view.week),('А',2))
            await self.program.send_weekly_lesson(call.bot,uid,p,session,self.config)
            self.assertIn('Шаг 2 из 6',call.bot.send_message.await_args.kwargs['text'])
            await self.mini._send_full_lesson(session,uid,{'level':'Б','week':1},call.message)
            self.assertIn('закрыт',call.message.answer.await_args.args[0])
            await self.program.cb_week_ack(call,session,AsyncMock())
            state=AsyncMock()
            state.get_data.return_value={'step_test': {'level':'В','week':2,'skill':'I','answers':[0,0]}}
            call.data='test_ans:2:2:0:3'
            await self.program.cb_test_answer(call,session,state,self.config)
            state.update_data.assert_not_awaited()
        self.assertEqual(before,await self.snapshot())

    async def test_only_matched_successful_purchase_unlocks_next_level(self):
        uid = self.uid
        call = await self.enter(uid)
        await self.diagnostic(uid,3)
        await self.db.execute('UPDATE participants SET week=6, is_active=false,graduated_at=now()')
        await self.db.execute("INSERT INTO bot_payments(user_id,tariff_id,status,amount,yoo_payment_id) VALUES($1,'s1_month','pending',5000,'p')",uid)
        before = await self.snapshot()
        self.enterContext(patch('bot_v2.services.yookassa_svc.get_payment_status',AsyncMock(return_value='succeeded')))
        self.enterContext(patch.object(self.payments,'notify_mizan_payment',AsyncMock()))
        self.enterContext(patch('bot_v2.services.barakah.accrue_referral_barakah',AsyncMock(return_value=None)))
        for invalid in ('check_pay:s3_full:p','check_pay:s1_month:missing'):
            call.data=invalid
            async with self.factory.begin() as session:
                await self.payments.cb_check_payment(call,session,self.config)
            self.assertEqual(before,await self.snapshot())
        call.data='check_pay:s1_month:p'
        async with self.factory.begin() as session:
            await self.payments.cb_check_payment(call,session,self.config)
        row=await self.db.fetchrow('SELECT level,week,is_active FROM participants')
        self.assertEqual(tuple(row),('Б',1,True))
        self.assertIn('Сезон 1',call.bot.send_message.await_args.kwargs['text'])
        self.assertEqual(before[1:],(await self.snapshot())[1:])
        await self.db.execute('UPDATE participants SET week=3')
        after=await self.snapshot()
        await self.diagnostic(uid,0)
        self.assertEqual(after,await self.snapshot())

    async def test_alternate_quiz_and_incomplete_diagnostic(self):
        await self.enter(self.uid,'forum_return')
        call=self.event(self.uid)
        call.data='kq_6_3'
        state=AsyncMock()
        state.get_data.return_value={'k_scores':[],'k_current':0,'lang':'ru'}
        async with self.factory.begin() as session:
            await self.ship.cb_korablik_answer(call,state,session,self.config)
            self.assertEqual(await self.db.fetchval('SELECT count(*) FROM participants'),0)
            await self.old._finish_diag(call,state,session,[3]*8,self.config)
        row=await self.db.fetchrow('SELECT level,week,vakt_level FROM participants')
        self.assertEqual(tuple(row),('А',1,'III'))

    async def test_background_paid_path_and_payment_race(self):
        from bot_v2.services.jobs import job_check_payments
        from bot_v2.db import engine
        from bot_v2.services import mizan_os, yookassa_svc
        uid=self.uid
        call=await self.enter(uid)
        await self.db.execute("INSERT INTO bot_payments(user_id,tariff_id,status,amount,yoo_payment_id) VALUES($1,'s1_month','pending',5000,'p')",uid)
        self.enterContext(patch.object(engine,'get_session_factory',return_value=self.factory))
        self.enterContext(patch.object(yookassa_svc,'get_payment_status',AsyncMock(return_value='succeeded')))
        self.enterContext(patch.object(mizan_os,'notify_mizan_payment',AsyncMock()))
        await asyncio.gather(job_check_payments(call.bot,self.config),self.diagnostic(uid,3))
        self.assertEqual(await self.db.fetchval('SELECT status FROM bot_payments'),'paid')
        rows=await self.db.fetch('SELECT level,week,is_active FROM participants')
        self.assertEqual([tuple(r) for r in rows],[('Б',1,True)])
        self.assertEqual(await self.db.fetchval('SELECT count(*) FROM week_acks'),0)

    async def test_offer_starts_on_credit_not_on_lesson_delivery(self):
        uid = self.uid
        await self.enter(uid)
        await self.diagnostic(uid, 0)
        await self.db.execute("UPDATE participants SET week=6 WHERE user_id=$1", uid)
        call, state, data = self.event(uid), AsyncMock(), {}
        async def update(**values):
            data.update(values)
        state.get_data.return_value = data
        state.update_data.side_effect = update
        async def offer():
            return await self.db.fetchval("SELECT value FROM bot_settings WHERE key=$1", f"s1_offer_at:{uid}")
        async with self.factory.begin() as session:
            row = await self.program.ParticipantRepo(session).get(uid)
            with patch.object(self.program, '_send_vakt_graduation_upsell', new_callable=AsyncMock) as send:
                await self.program.send_weekly_lesson(call.bot, uid, row, session, self.config)
                send.assert_not_called()
        self.assertIsNone(await offer())
        questions = self.program.get_test('А',6,'I')
        for passed in (False, True):
            async with self.factory.begin() as session:
                await self.program.cb_week_ack(call, session, state, self.config)
            positions = set()
            for idx, question in enumerate(questions):
                buttons = call.message.answer.await_args.kwargs['reply_markup'].inline_keyboard
                answer = (question['correct'] + (0 if passed and idx != 1 else 1)) % 4
                for position, (button,) in enumerate(buttons):
                    canonical = int(button.callback_data.split(':')[3])
                    self.assertTrue(button.text.endswith(question['opts'][canonical][:40]))
                    if canonical == question['correct']:
                        positions.add(position)
                    if canonical == answer:
                        call.data = button.callback_data
                async with self.factory.begin() as session:
                    await self.program.cb_test_answer(call, session, state, self.config)
            self.assertEqual(len(positions), 3)
            self.assertEqual(bool(await offer()), passed)
        first = await offer()
        async with self.factory.begin() as session:
            await self.program.cb_test_answer(call, session, state, self.config)
        self.assertEqual(await offer(), first)
        texts = [str(c.kwargs.get('text','')) for c in call.bot.send_message.await_args_list]
        self.assertEqual(sum('3 500' in text for text in texts), 1)
        self.assertEqual(await self.db.fetchval('SELECT count(*) FROM tracker_records'), 0)
