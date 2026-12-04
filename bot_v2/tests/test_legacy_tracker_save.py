"""Exercise actual WebApp routing without Telegram calls or database writes."""
import ast
import asyncio
from datetime import date
import json
import logging
from pathlib import Path
from types import SimpleNamespace
import unittest
from unittest.mock import AsyncMock, MagicMock

SOURCE = Path(__file__).parents[1] / 'handlers/miniapp.py'


def load_handler():
    tree = ast.parse(SOURCE.read_text())
    query = MagicMock()
    query.values.return_value = query
    query.on_conflict_do_update.return_value = query
    context = dict(json=json, logger=logging.getLogger('legacy_tracker_test'),
                   Message=object, AsyncSession=object, Config=object,
                   date=date, insert=lambda _: query, TrackerRecord=object)
    for name in ['_save_wheel', '_check_task', '_send_full_lesson',
                 '_send_curator_report', '_send_balance']:
        context[name] = AsyncMock()
    # Load the old writer if present so the test fails against the unsafe code.
    for name in ['_save_tracker', 'handle_webapp_data']:
        node = next((n for n in tree.body if isinstance(n, ast.AsyncFunctionDef)
                     and n.name == name), None)
        if node:
            node.decorator_list = []
            exec(compile(ast.fix_missing_locations(ast.Module(body=[node], type_ignores=[])),
                         str(SOURCE), 'exec'), context)
    return context


def message(payload, raw=False):
    return SimpleNamespace(from_user=SimpleNamespace(id=900001),
        web_app_data=SimpleNamespace(data=payload if raw else json.dumps(payload)),
        answer=AsyncMock())


def no_writes():
    return SimpleNamespace(execute=AsyncMock(side_effect=AssertionError('Source write forbidden')),
                           add=MagicMock(side_effect=AssertionError('Source write forbidden')))


class LegacyTrackerSaveTest(unittest.IsolatedAsyncioTestCase):
    async def test_snapshots_patches_and_unchecks_are_rejected_without_writes(self):
        for habits in [{}, {'daily': {'azkar_e': True}},
                       {'daily': {'azkar_e': False}},
                       {'2026-07-31': {'fajr': True}, 'weekly': {'mirror': True}},
                       {'tasks': {'Б:2:III:0': True}}, None, ['invalid']]:
            with self.subTest(habits=habits):
                c, db = load_handler(), no_writes()
                msg = message({'action': 'save_tracker', 'habits': habits})
                await c['handle_webapp_data'](msg, db)
                db.execute.assert_not_awaited()
                db.add.assert_not_called()
                msg.answer.assert_awaited_once()
                self.assertIn('/cabinet', msg.answer.await_args.args[0])
                c['_check_task'].assert_not_awaited()

    async def test_concurrent_stale_snapshots_cannot_restore_an_uncheck(self):
        c, db = load_handler(), no_writes()
        messages = [message({'action': 'save_tracker', 'habits': {
            'daily': {'azkar_e': bool(i % 2)}, 'tasks': {'0': bool(i % 2)}}})
                    for i in range(20)]
        await asyncio.gather(*(c['handle_webapp_data'](m, db) for m in messages))
        db.execute.assert_not_awaited()
        db.add.assert_not_called()
        self.assertTrue(all(m.answer.await_count == 1 for m in messages))

    async def test_malformed_json_and_non_object_payload_do_not_crash_or_write(self):
        for raw in ['{', '[]', 'null', '42', '"text"', '{"action": []}']:
            with self.subTest(raw=raw):
                c, db = load_handler(), no_writes()
                await c['handle_webapp_data'](message(raw, raw=True), db)
                db.execute.assert_not_awaited()
                db.add.assert_not_called()

    async def test_other_actions_keep_their_existing_routes(self):
        routes = {'save_wheel': '_save_wheel', 'check_task': '_check_task',
                  'open_lesson': '_send_full_lesson', 'curator_report': '_send_curator_report',
                  'get_balance': '_send_balance'}
        for action, target in routes.items():
            with self.subTest(action=action):
                c, db = load_handler(), no_writes()
                msg = message({'action': action})
                await c['handle_webapp_data'](msg, db)
                c[target].assert_awaited_once()
                msg.answer.assert_not_awaited()
                db.execute.assert_not_awaited()


class LegacyTrackerPostgresTest(unittest.IsolatedAsyncioTestCase):
    async def test_concurrent_snapshots_leave_tracker_and_progress_unchanged(self):
        import os
        dsn = os.environ.get('IQB_TEST_PG_DSN')
        if not dsn:
            self.skipTest('Disposable PostgreSQL DSN required')
        import asyncpg
        import uuid
        from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
        schema = 'iqb_legacy_' + uuid.uuid4().hex
        conn = await asyncpg.connect(dsn)
        engine = None
        try:
            await conn.execute('CREATE SCHEMA ' + schema)
            await conn.execute('SET search_path TO ' + schema)
            await conn.execute('''
                CREATE TABLE tracker_records(user_id BIGINT,date DATE,habits JSONB);
                CREATE TABLE participants(user_id BIGINT,level TEXT,week INT,is_active BOOLEAN);
                CREATE TABLE week_acks(user_id BIGINT,level TEXT,week INT);
                CREATE TABLE task_completions(user_id BIGINT,level TEXT,week INT,task_index INT);
                INSERT INTO tracker_records VALUES(900001,'2026-07-31',
                    '{"daily":{"azkar_e":false,"quran":true},"tasks":{"0":false}}');
                INSERT INTO participants VALUES(900001,'Б',2,true);
                INSERT INTO week_acks VALUES(900001,'А',1);
                INSERT INTO task_completions VALUES(900001,'А',1,0);
            ''')
            tables = ['tracker_records', 'participants', 'week_acks', 'task_completions']
            async def snapshot():
                return {table: [dict(r) for r in await conn.fetch('SELECT * FROM ' + table)]
                        for table in tables}
            before = await snapshot()
            # Same disposable database, SQLAlchemy session as used by the bot.
            engine = create_async_engine(dsn.replace('postgresql:', 'postgresql+asyncpg:', 1),
                connect_args={'server_settings': {'search_path': schema}})
            async def stale_snapshot(i):
                async with AsyncSession(engine) as session:
                    async with session.begin():
                        await load_handler()['handle_webapp_data'](message({
                            'action': 'save_tracker',
                            'habits': {'daily': {'azkar_e': bool(i % 2)},
                                       'tasks': {'0': True}}}), session)
            await asyncio.gather(*(stale_snapshot(i) for i in range(20)))
            self.assertEqual(await snapshot(), before)
        finally:
            if engine:
                await engine.dispose()
            await conn.execute('SET search_path TO public')
            await conn.execute('DROP SCHEMA ' + schema + ' CASCADE')
            await conn.close()
