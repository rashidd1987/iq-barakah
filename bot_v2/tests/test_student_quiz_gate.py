"""Exercise real callback bodies without Telegram/network or private data."""
import ast
from pathlib import Path
from types import SimpleNamespace
import unittest
from unittest.mock import AsyncMock, MagicMock
from iqb_shared.quiz import quiz_passed

QUESTIONS=[{'opts':['a','b','c'],'correct':1} for _ in range(3)]

class QuizRuleTest(unittest.TestCase):
 def test_requires_complete_answers_and_two_thirds(self):
  for answers in [None,[],[1],[1,0,0],[True,1,1],[-1,1,1],[9,1,1]]:
   self.assertFalse(quiz_passed(QUESTIONS,answers))
  self.assertTrue(quiz_passed(QUESTIONS,[0,1,1]))
  self.assertFalse(quiz_passed([],[]))

class BotQuizGateTest(unittest.IsolatedAsyncioTestCase):
 async def scenario(self,previous,answer=1,index=2,total=3,step=2,stored_skill='III'):
  source=Path(__file__).parents[1]/'handlers/program.py'
  node=next(n for n in ast.parse(source.read_text()).body if isinstance(n,ast.AsyncFunctionDef) and n.name=='cb_test_answer')
  node.decorator_list=[]
  p=SimpleNamespace(id=1,level='Б',week=2,is_active=True,vakt_level='III')
  repo=SimpleNamespace(get=AsyncMock(return_value=p))
  result=SimpleNamespace(scalar_one_or_none=lambda:p)
  session=SimpleNamespace(execute=AsyncMock(return_value=result))
  query=MagicMock();query.where.return_value=query;query.with_for_update.return_value=query;query.execution_options.return_value=query
  state=SimpleNamespace(get_data=AsyncMock(return_value={'step_test':{'level':'Б','week':2,'skill':stored_skill,'orders':[[0,1]]*3,'answers':previous}}),update_data=AsyncMock())
  call=SimpleNamespace(answer=AsyncMock(),from_user=SimpleNamespace(id=999),data=f'test_ans:{step}:{index}:{answer}:{total}',message=SimpleNamespace(answer=AsyncMock()))
  complete=AsyncMock()
  c={k:object for k in ['CallbackQuery','AsyncSession','FSMContext','Config']}
  c.update(student_view=AsyncMock(return_value=p),ParticipantRepo=lambda _:repo,Participant=SimpleNamespace(id=1),select=lambda _:query,_user_lang=AsyncMock(return_value='ru'),get_test=lambda *args:QUESTIONS,quiz_passed=quiz_passed,_complete_step=complete,InlineKeyboardButton=lambda **kw:kw,InlineKeyboardMarkup=lambda **kw:kw)
  exec(compile(ast.Module(body=[node],type_ignores=[]),str(source),'exec'),c)
  await c['cb_test_answer'](call,session,state)
  return complete,call,session
 async def test_all_wrong_answers_do_not_complete(self):
  complete,_,_=await self.scenario([0,0],answer=0)
  complete.assert_not_awaited()
 async def test_valid_full_attempt_completes(self):
  complete,_,session=await self.scenario([1,1],answer=0)
  complete.assert_awaited_once();session.execute.assert_awaited_once()
 async def test_skipped_question_forged_total_old_step_changed_skill_rejected(self):
  for kwargs in [{'previous':[]},{'previous':[1,1],'total':1},{'previous':[1,1],'step':1},{'previous':[1,1],'stored_skill':'I'}]:
   complete,_,_=await self.scenario(**kwargs);complete.assert_not_awaited()

import os

@unittest.skipUnless(os.environ.get('IQB_TEST_PG_DSN'),'Disposable PostgreSQL DSN required')
class BotQuizConcurrencyTest(unittest.IsolatedAsyncioTestCase):
 async def test_concurrent_last_answers_advance_exactly_once(self):
  import asyncio
  from sqlalchemy import select
  from sqlalchemy.dialects.postgresql import insert
  from sqlalchemy.ext.asyncio import create_async_engine,async_sessionmaker
  from bot_v2.db.models import Participant,WeekAck
  from bot_v2.db.repositories import ParticipantRepo
  from ACTIVE.pwa_api.tests import test_program_progress_postgres as fixture
  case=fixture.ProgramProgressTest('test_duplicate_concurrent_ack_advances_once')
  await case.asyncSetUp()
  engine=None
  try:
   await case.pool.execute('ALTER TABLE participants ADD COLUMN last_active TIMESTAMPTZ')
   await case.participant()
   engine=create_async_engine(os.environ['IQB_TEST_PG_DSN'].replace('postgresql://','postgresql+asyncpg://'),connect_args={'server_settings':{'search_path':case.schema}})
   factory=async_sessionmaker(engine,expire_on_commit=False)
   source=Path(__file__).parents[1]/'handlers/program.py'
   nodes=[n for n in ast.parse(source.read_text()).body if isinstance(n,ast.AsyncFunctionDef) and n.name in ['cb_test_answer','_complete_step']]
   for n in nodes:n.decorator_list=[]
   shared={'step_test':{'level':'Б','week':2,'skill':'III','orders':[[0,1]]*3,'answers':[1,1]}}
   async def read():return shared.copy()
   async def update(**kw):shared.update(kw)
   state=SimpleNamespace(get_data=read,update_data=update)
   c={k:object for k in ['CallbackQuery','AsyncSession','FSMContext','Config']}
   from bot_v2.services.forum_access import student_view
   c.update(student_view=student_view,ParticipantRepo=ParticipantRepo,Participant=Participant,WeekAck=WeekAck,select=select,insert=insert,_user_lang=AsyncMock(return_value='ru'),get_test=lambda *args:QUESTIONS,quiz_passed=quiz_passed,LEVEL_WEEKS={'Б':8},t=lambda *args,**kw:'test',asyncio=asyncio,_send_next_step=AsyncMock())
   exec(compile(ast.Module(body=nodes,type_ignores=[]),str(source),'exec'),c)
   async def answer():
    call=SimpleNamespace(answer=AsyncMock(),from_user=SimpleNamespace(id=case.uid),data='test_ans:2:2:1:3',message=SimpleNamespace(answer=AsyncMock()),bot=None)
    async with factory() as session:
     async with session.begin():await c['cb_test_answer'](call,session,state)
   await asyncio.gather(*(answer() for _ in range(10)))
   self.assertEqual(await case.pool.fetchval('SELECT COUNT(*) FROM week_acks'),1)
   self.assertEqual(await case.pool.fetchval('SELECT week FROM participants WHERE user_id=$1',case.uid),3)
  finally:
   if engine:await engine.dispose()
   await case.asyncTearDown()

class WeeklyReminderTest(unittest.IsolatedAsyncioTestCase):
 async def test_reminder_preserves_unpassed_and_last_steps(self):
  from contextlib import asynccontextmanager
  import logging
  source=Path(__file__).parents[1]/'main.py'
  node=next(n for n in ast.parse(source.read_text()).body if isinstance(n,ast.AsyncFunctionDef) and n.name=='_job_weekly_lesson')
  class RemoveImports(ast.NodeTransformer):
   def visit_ImportFrom(self,node):return None
  node=RemoveImports().visit(node)
  participants=[SimpleNamespace(user_id=i,week=w,level='Б',is_active=True) for i,w in enumerate([2,8],1)]
  query=MagicMock();query.join.return_value=query;query.where.return_value=query
  result=SimpleNamespace(all=lambda:[(p,None) for p in participants])
  @asynccontextmanager
  async def transaction():yield
  session=SimpleNamespace(begin=transaction,execute=AsyncMock(return_value=result),flush=AsyncMock())
  @asynccontextmanager
  async def connection():yield session
  send=AsyncMock()
  repo=SimpleNamespace(get=AsyncMock(side_effect=lambda uid: next(p for p in participants if p.user_id==uid)))
  c=dict(Bot=object,ParticipantRepo=lambda _:repo,Participant=SimpleNamespace(user_id=1,is_active=True),User=SimpleNamespace(id=1),select=lambda *a:query,get_session_factory=lambda:connection,send_weekly_lesson=send,logger=logging.getLogger('test'))
  exec(compile(ast.fix_missing_locations(ast.Module(body=[node],type_ignores=[])),str(source),'exec'),c)
  await c['_job_weekly_lesson'](object(),object())
  self.assertEqual([p.week for p in participants],[2,8])
  self.assertTrue(all(p.is_active for p in participants))
  self.assertEqual(send.await_count,2)
