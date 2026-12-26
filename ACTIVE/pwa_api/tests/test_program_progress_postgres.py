"""Run against a disposable PostgreSQL cluster, never a production database."""
import asyncio
from datetime import date, timedelta
import importlib.util
import os
from pathlib import Path
import sys
import types
import unittest
import time
from unittest.mock import patch
import uuid

import asyncpg
import httpx

stub = types.ModuleType('bot_v2.services.jarwas')
stub.setup_jarwas = lambda *_: None
async def reflection(*_, **__): return ''
stub.ask_jarwas_muhasaba = reflection
sys.modules['bot_v2.services.jarwas'] = stub
spec = importlib.util.spec_from_file_location('pwa_progress_test', Path(__file__).parents[1] / 'main.py')
api = importlib.util.module_from_spec(spec)
spec.loader.exec_module(api)

SCHEMA = '''
CREATE TABLE users(id BIGINT PRIMARY KEY, forum_start BOOLEAN, name TEXT, username TEXT, email TEXT, phone TEXT,
 referral_code TEXT, barakah_balance INT DEFAULT 0, referred_by BIGINT, created_at TIMESTAMPTZ DEFAULT NOW());
CREATE TABLE pwa_users(id SERIAL PRIMARY KEY, tg_id BIGINT, email TEXT);
CREATE TABLE participants(id SERIAL PRIMARY KEY, user_id BIGINT REFERENCES users(id), level TEXT, week INT,
 vakt_level TEXT, is_active BOOLEAN, activated_at TIMESTAMPTZ DEFAULT NOW(), graduated_at TIMESTAMPTZ);
CREATE TABLE week_acks(id SERIAL PRIMARY KEY,user_id BIGINT REFERENCES users(id),level TEXT,week INT,
 acked_at TIMESTAMPTZ,CONSTRAINT uq_week_ack UNIQUE(user_id,level,week));
CREATE TABLE task_completions(id SERIAL,user_id BIGINT);
CREATE TABLE tracker_records(id SERIAL,user_id BIGINT,date DATE,habits JSONB DEFAULT '{}'::jsonb,updated_at TIMESTAMP,CONSTRAINT uq_tracker_day UNIQUE(user_id,date));
CREATE TABLE muhasaba_logs(id SERIAL,user_id BIGINT,created_at TIMESTAMPTZ);
CREATE TABLE wheel_records(id SERIAL,user_id BIGINT,scores JSONB,created_at TIMESTAMPTZ);
CREATE TABLE diag_results(id SERIAL,user_id BIGINT);
CREATE TABLE bot_settings(key TEXT PRIMARY KEY,value TEXT);
CREATE TABLE bot_payments(id SERIAL,user_id BIGINT,status TEXT,amount INT,tariff_id TEXT,yoo_payment_id TEXT);
'''

@unittest.skipUnless(os.getenv('IQB_TEST_PG_DSN'), 'Disposable PostgreSQL DSN required')
class ProgramProgressTest(unittest.IsolatedAsyncioTestCase):
 async def asyncSetUp(self):
  self.schema='iqb_progress_'+uuid.uuid4().hex
  self.dsn=os.environ['IQB_TEST_PG_DSN']
  admin=await asyncpg.connect(self.dsn)
  await admin.execute('CREATE SCHEMA '+self.schema)
  await admin.close()
  self.pool=await asyncpg.create_pool(self.dsn,min_size=1,max_size=12,
    server_settings={'search_path':self.schema},init=api._init_connection)
  self.original_pool=api.db_pool;api.db_pool=self.pool
  await self.pool.execute(SCHEMA)
  self.uid=90000000001
  await self.pool.execute("INSERT INTO users(id,name,referral_code) VALUES($1,'QA Student','fixture')",self.uid)
  self.client=httpx.AsyncClient(transport=httpx.ASGITransport(app=api.app),base_url='http://test',
    headers={'Authorization':'Bearer '+api.make_mobile_token(self.uid)})
  api._rate_store.clear()
 async def asyncTearDown(self):
  await self.client.aclose();api.db_pool=self.original_pool;await self.pool.close()
  admin=await asyncpg.connect(self.dsn);await admin.execute('DROP SCHEMA '+self.schema+' CASCADE');await admin.close()
 async def participant(self,level='Б',week=2,active=True):
  return await self.pool.fetchval('INSERT INTO participants(user_id,level,week,vakt_level,is_active) VALUES($1,$2,$3,\'III\',$4) RETURNING id',self.uid,level,week,active)
 async def ack(self,level='Б',week=2):
  return await self.client.post('/mobile/week-ack',json={'level':level,'week':week,'answers':[q['correct'] for q in (api._load_quiz(level,week) or {}).get('III',[])]})
 async def test_theme_is_account_scoped_and_never_edits_learning_records(self):
  await api._run_migrations()
  await self.participant()
  await self.pool.execute("INSERT INTO tracker_records(user_id,date,habits) VALUES($1,CURRENT_DATE,$2)",self.uid,{'tasks':{'a':True,'b':False}})
  async def snapshot():
   return [await self.pool.fetch('SELECT * FROM '+table) for table in ('tracker_records','week_acks','participants')]
  before=await snapshot()
  path='/mobile/theme'
  account=str(self.uid)
  baseline=await self.client.get(path)
  self.assertIn('no-store',baseline.headers['cache-control'])
  self.assertEqual(baseline.json(),dict(account=account,palette='classic',mode='light',revision=0))
  self.assertEqual(await self.pool.fetchval('SELECT COUNT(*) FROM mobile_theme'),0)
  for payload,status in [({'mode':'system','account':'1'},409),({'mode':'night'},422),({'palette':'red'},422),
                         ({'initialize':'true','mode':'light'},422),({'mode':'dark','user_id':1},422),({},422)]:
   self.assertEqual((await self.client.post(path,json={'account':account,**payload})).status_code,status)
  self.assertEqual((await self.client.get(path,headers={'Authorization':'Bearer invalid'})).status_code,401)
  self.assertEqual((await self.client.post(path,headers={'Authorization':'Bearer invalid'},json={'account':account,'mode':'light'})).status_code,401)
  saved=(await self.client.post(path,json=dict(account=account,mode='dark',palette='feminine',initialize=True))).json()
  self.assertEqual(saved,dict(account=account,mode='dark',palette='feminine',revision=1))
  await api._run_migrations()
  self.assertEqual((await self.client.post(path,json=dict(account=account,mode='light',initialize=True))).json(),saved)
  await self.pool.execute("INSERT INTO users(id,name) VALUES(91002,'Other')")
  other=await self.client.get(path,headers={'Authorization':'Bearer '+api.make_mobile_token(91002)})
  self.assertEqual(other.json()['revision'],0)
  self.assertEqual((await self.client.get(path)).json(),saved)
  self.assertEqual(await snapshot(),before)

 async def test_theme_concurrent_import_and_partial_updates(self):
  await api._run_migrations()
  async def change(**fields):
   r=await self.client.post('/mobile/theme',json={'account':str(self.uid),**fields})
   self.assertEqual(r.status_code,200)
   return r.json()
  await asyncio.gather(change(mode='dark'),change(palette='feminine'),
                       change(mode='light',palette='classic',initialize=True))
  saved=(await self.client.get('/mobile/theme')).json()
  self.assertEqual((saved['mode'],saved['palette']),('dark','feminine'))
  self.assertIn(saved['revision'],(2,3))
  changed=await change(mode='system')
  self.assertEqual(changed['palette'],'feminine')
  self.assertEqual(changed['revision'],saved['revision']+1)

 async def test_task_counter_uses_all_retained_marks_not_legacy_events(self):
  await self.participant()
  await self.pool.execute('INSERT INTO task_completions(user_id) VALUES($1),($1)', self.uid)
  # Old date deliberately outside default 30-day client history window.
  await self.pool.execute("INSERT INTO tracker_records(user_id,date,habits) VALUES($1,'2026-01-01',$2)",self.uid,{'tasks':{'0':True,'1':False,'Б:2:III:0':True},'daily':{'quran':True}})
  await self.pool.execute("INSERT INTO tracker_records(user_id,date,habits) VALUES($1,'2026-12-01',$2)",self.uid,{'tasks':{'Б:2:III:0':True}})
  await self.pool.execute("INSERT INTO tracker_records(user_id,date,habits) VALUES(90002,'2026-01-01',$1)",{'tasks':{'0':True}})
  before=await self.pool.fetch('SELECT user_id,date,habits FROM tracker_records ORDER BY user_id,date')
  p=(await self.client.get('/mobile/profile')).json()['program']
  self.assertEqual(p['tasks_completed'],3)
  self.assertEqual(p['legacy_tasks_completed'],2)
  self.assertEqual(await self.pool.fetch('SELECT user_id,date,habits FROM tracker_records ORDER BY user_id,date'),before)
  response=await self.client.post('/mobile/tracker',json={'date':'2026-12-01','habits':{'tasks':{'Б:2:III:0':False}}})
  self.assertEqual(response.status_code,200)
  p=(await self.client.get('/mobile/profile')).json()['program']
  self.assertEqual(p['tasks_completed'],2)
  self.assertEqual(p['legacy_tasks_completed'],2)
  self.assertEqual(p['weeks_completed'],0)

 async def test_forum_six_quizzes_then_paid_path(self):
  await self.pool.execute('UPDATE users SET forum_start=true WHERE id=$1', self.uid)
  row=await self.participant('А',1)
  for step in range(1,7):
   self.assertEqual((await self.client.get(f'/mobile/content/А/{step}')).status_code,200)
   self.assertEqual((await self.client.get('/mobile/content/Б/1')).status_code,403)
   if step<6:
    self.assertEqual((await self.client.get(f'/mobile/content/А/{step+1}')).status_code,403)
   self.assertEqual((await self.ack('А',step)).json()['graduated'],step==6)
  for tariff,status in [('forum_27_06','paid'),('vakt','paid'),('s1_month','pending'),('s3_full','refunded')]:
   await self.pool.execute('INSERT INTO bot_payments(user_id,tariff_id,status,amount) VALUES($1,$2,$3,100)',self.uid,tariff,status)
  self.assertEqual((await self.client.get('/mobile/quiz/Б/1')).status_code,403)
  self.assertFalse((await self.client.get('/mobile/participant')).json()['is_active'])
  self.assertEqual((await self.client.get('/mobile/profile?lessons=true')).json()['lessons'],{})
  await self.pool.execute("UPDATE bot_payments SET status='paid' WHERE tariff_id='s1_month'")
  await self.pool.execute("UPDATE participants SET level='Б',week=1,is_active=true,graduated_at=NULL WHERE id=$1",row)
  self.assertEqual((await self.client.get('/mobile/content/Б/1')).status_code,200)
  self.assertEqual((await self.client.get('/mobile/content/Б/2')).status_code,403)
  bundle=(await self.client.get('/mobile/profile?lessons=true')).json()['lessons']
  self.assertEqual({level:len(lessons) for level,lessons in bundle.items()},{'Б':1})
  self.assertEqual(bundle['Б'][0]['text'],api._load_lesson_content('Б',1)['text'])
  self.assertEqual(bundle['Б'][0]['quiz'],api._load_quiz('Б',1))

 async def test_old_forum_position_is_read_only_and_concurrent_start_credits_are_real(self):
  await self.participant('Б',4)
  await self.pool.execute("INSERT INTO bot_payments(user_id,tariff_id,status,amount) VALUES($1,'forum_27_06','paid',1500)",self.uid)
  await self.pool.execute("INSERT INTO week_acks(user_id,level,week,acked_at) VALUES($1,'Б',2,now()),($1,'А',2,now())",self.uid)
  await self.pool.execute("INSERT INTO tracker_records(user_id,date,habits) VALUES($1,CURRENT_DATE,$2)",self.uid,{'tasks':{'a':True,'b':False}})
  async def snapshot():
   return [await self.pool.fetch('SELECT * FROM '+table) for table in ('participants','tracker_records','week_acks')]
  before=await snapshot()
  p=(await self.client.get('/mobile/profile?lessons=true')).json()
  self.assertEqual((p['program']['level'],p['program']['week'],p['program']['weeks_completed'],p['lessons']),('А',1,2,{}))
  self.assertEqual((await self.client.get('/mobile/participant')).json()['level'],'А')
  for level in ('Б','В','Г'):
   for route in ('quiz','content'):
    self.assertEqual((await self.client.get(f'/mobile/{route}/{level}/1')).status_code,403)
  self.assertEqual((await self.ack('Б',2)).status_code,403)
  self.assertEqual((await self.client.post('/mobile/week-ack',json={'level':'А','week':1,'answers':[]})).status_code,403)
  self.assertEqual(before,await snapshot())
  responses=await asyncio.gather(*(self.ack('А',1) for _ in range(4)))
  self.assertTrue(all(r.status_code==200 for r in responses))
  self.assertEqual((await self.client.get('/mobile/participant')).json()['week'],3)
  for step in range(3,7):
   self.assertEqual((await self.ack('А',step)).json()['graduated'],step==6)
  self.assertFalse((await self.client.get('/mobile/participant')).json()['is_active'])
  self.assertEqual((await self.client.get('/mobile/content/Б/1')).status_code,403)
  after=await snapshot()
  self.assertEqual(before[:2],after[:2])
  self.assertEqual(len(after[2]),7)
  self.assertTrue(all(row in after[2] for row in before[2]))
  for tariff in ('s1_month','s1_full','s3_full'):
   await self.pool.execute("INSERT INTO bot_payments(user_id,tariff_id,status,amount) VALUES($1,$2,'paid',5000)",self.uid,tariff)
   self.assertEqual((await self.client.get('/mobile/participant')).json()['week'],4)
   self.assertEqual((await self.client.get('/mobile/content/Б/4')).status_code,200)
   await self.pool.execute("UPDATE bot_payments SET status='refunded' WHERE tariff_id=$1",tariff)
   self.assertEqual((await self.client.get('/mobile/content/Б/1')).status_code,403)
  self.assertEqual(after,await snapshot())

 async def test_paid_bundle_matches_every_open_step_without_future_lessons(self):
  for level,offset in api.LEVEL_OFFSET.items():
   for week in range(1,api.LEVEL_WEEKS[level]+1):
    bundle=api._season_materials({'level':level,'week':week})
    self.assertEqual(sum(map(len,bundle.values())),max(0,offset+week-6))
    for key,rows in bundle.items():
     for i,row in enumerate(rows,1):
      source=api._load_lesson_content(key,i)
      self.assertEqual(row['text'],source['text'])
      self.assertEqual(row['tasks'],source['tasks'])
      self.assertEqual(row['quiz'],api._load_quiz(key,i))

 async def test_profile_and_participant_choose_same_active_then_latest(self):
  await self.participant('А',6,False);chosen=await self.participant();await self.participant('В',1,False)
  for _ in range(2):
   p=(await self.client.get('/mobile/participant')).json();profile=(await self.client.get('/mobile/profile')).json()['program']
   self.assertEqual((p['level'],p['week']),('Б',2));self.assertEqual((profile['level'],profile['week']),('Б',2))
 async def test_multiple_active_records_update_only_selected_id(self):
  older=await self.participant('А',2,True)
  chosen=await self.participant('Б',2,True)
  self.assertEqual((await self.ack()).status_code,200)
  self.assertEqual(await self.pool.fetchval('SELECT week FROM participants WHERE id=$1',older),2)
  self.assertEqual(await self.pool.fetchval('SELECT week FROM participants WHERE id=$1',chosen),3)
  current=(await self.client.get('/mobile/profile')).json()['program']
  self.assertEqual((current['level'],current['week']),('Б',3))
 async def test_no_active_program_chooses_latest(self):
  await self.participant('А',6,False);await self.participant('Б',8,False)
  self.assertEqual((await self.client.get('/mobile/profile')).json()['program']['level'],'Б')
 async def test_ack_persists_and_next_step_survives_new_connection(self):
  chosen=await self.participant();await self.participant('В',1,False)
  self.assertEqual((await self.ack()).status_code,200)
  async with self.pool.acquire() as connection:
   self.assertEqual(await connection.fetchval('SELECT COUNT(*) FROM week_acks WHERE user_id=$1',self.uid),1)
   self.assertEqual(await connection.fetchval('SELECT week FROM participants WHERE id=$1',chosen),3)
  self.assertEqual((await self.client.get('/mobile/participant')).json()['week'],3)
  self.assertEqual((await self.client.get('/mobile/profile')).json()['program']['weeks_completed'],1)
 async def test_duplicate_concurrent_ack_advances_once(self):
  await self.participant();other=await self.participant('В',2,False)
  responses=await asyncio.gather(*[self.ack() for _ in range(10)])
  self.assertTrue(all(r.status_code==200 for r in responses))
  self.assertEqual(await self.pool.fetchval('SELECT COUNT(*) FROM week_acks'),1)
  self.assertEqual((await self.client.get('/mobile/participant')).json()['week'],3)
  self.assertEqual(await self.pool.fetchval('SELECT week FROM participants WHERE id=$1',other),2)
 async def test_wrong_level_future_invalid_and_inactive_do_not_write(self):
  chosen=await self.participant()
  for level,week,expected in [('В',2,409),('Б',3,409),('Б',1,409),('X',1,400),('А',7,400),('Б',0,400)]:
   self.assertEqual((await self.ack(level,week)).status_code,expected)
  await self.pool.execute('UPDATE participants SET is_active=FALSE WHERE id=$1',chosen)
  self.assertEqual((await self.ack()).status_code,403)
  self.assertEqual(await self.pool.fetchval('SELECT COUNT(*) FROM week_acks'),0)
 async def test_graduation_is_idempotent_and_does_not_open_next_season(self):
  await self.participant('А',6)
  for _ in range(2):
   r=await self.ack('А',6);self.assertEqual(r.status_code,200);self.assertTrue(r.json()['graduated'])
  current=(await self.client.get('/mobile/participant')).json()
  self.assertEqual(current['level'],'А');self.assertEqual(current['week'],6);self.assertFalse(current['is_active'])
  self.assertEqual(await self.pool.fetchval('SELECT COUNT(*) FROM week_acks'),1)
 async def test_offer_only_after_final_start_credit(self):
  await self.participant('А',6)
  key=f's1_offer_at:{self.uid}'
  async def deadline():
   return await self.pool.fetchval('SELECT value FROM bot_settings WHERE key=$1',key)
  await self.client.get('/mobile/content/А/6')
  wrong=[(q['correct']+1)%4 for q in api._load_quiz('А',6)['III']]
  response=await self.client.post('/mobile/week-ack',json={'level':'А','week':6,'answers':wrong})
  self.assertEqual(response.status_code,403)
  self.assertIsNone(await deadline())
  results=await asyncio.gather(*[self.ack('А',6) for _ in range(4)])
  self.assertTrue(all(r.status_code==200 for r in results))
  self.assertAlmostEqual(int(await deadline()),time.time()+48*3600,delta=10)
  await self.pool.execute("UPDATE bot_settings SET value='1234' WHERE key=$1",key)
  await self.ack('А',6)
  self.assertEqual(await deadline(),'1234')
  self.assertEqual(await self.pool.fetchval('SELECT COUNT(*) FROM tracker_records'),0)

 async def test_update_failure_rolls_back_ack(self):
  await self.participant()
  await self.pool.execute("CREATE FUNCTION fail_update() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN RAISE EXCEPTION 'test write failure'; END$$; CREATE TRIGGER fail_update BEFORE UPDATE ON participants FOR EACH ROW EXECUTE FUNCTION fail_update()")
  with self.assertRaises(Exception): await self.ack()
  self.assertEqual(await self.pool.fetchval('SELECT COUNT(*) FROM week_acks'),0)
  self.assertEqual((await self.client.get('/mobile/participant')).json()['week'],2)
 async def test_anonymous_and_wrong_scope_cannot_write(self):
  await self.participant()
  for headers in [{},{'Authorization':'Bearer '+api.jwt.encode({'scope':'other','tg_id':self.uid},api.SECRET,algorithm=api.ALGORITHM)}]:
   async with httpx.AsyncClient(transport=httpx.ASGITransport(app=api.app),base_url='http://test') as client:
    r=await client.post('/mobile/week-ack',headers=headers,json={'level':'Б','week':2});self.assertIn(r.status_code,[401,403])
  self.assertEqual(await self.pool.fetchval('SELECT COUNT(*) FROM week_acks'),0)


 async def test_habit_selection_is_independent_of_history_and_credits(self):
  await api._run_migrations()
  await self.participant()
  old={'tasks':{'Б:2:III:0':True,'0':False},'daily':{'quran':False},'namaz':{'fajr':True}}
  await self.pool.execute("INSERT INTO tracker_records(user_id,date,habits) VALUES($1,'2026-12-01',$2)",self.uid,old)
  path='/mobile/habits'
  self.assertFalse(any(x['active'] for x in (await self.client.get(path)).json()))
  for flag in [True,False,True]:
   result=await self.client.post(path,json={'id':'fajr','active':flag})
   self.assertEqual(result.status_code,200,result.text)
   self.assertEqual(next(x for x in result.json() if x['id']=='fajr')['active'],flag)
  self.assertEqual(await self.pool.fetchval('SELECT count(*) FROM tracker_records'),1)
  self.assertEqual(await self.pool.fetchval('SELECT habits FROM tracker_records'),old)
  self.assertEqual(await self.pool.fetchval('SELECT week FROM participants'),2)
  self.assertEqual(await self.pool.fetchval('SELECT count(*) FROM week_acks'),0)

 async def test_habits_concurrent_edits_restore_and_isolation(self):
  await api._run_migrations()
  path='/mobile/habits'
  async def add(name):
   r=await self.client.post(path,json={'name':name,'active':True})
   self.assertEqual(r.status_code,200,r.text)
  await asyncio.gather(*(add(n) for n in ['Чтение','  чтение ','ЧТЕНИЕ','Коран','Прогулка']))
  active=[x for x in (await self.client.get(path)).json() if x['active']]
  self.assertEqual(len(active),3)
  self.assertIn('quran',[x['id'] for x in active])
  key=next(x['id'] for x in active if x['label'].casefold()=='чтение')
  self.assertTrue(key.startswith('custom_'))
  self.assertEqual(await self.pool.fetchval('SELECT count(*) FROM tracker_records'),0)
  for day,flag in [(1,True),(2,False)]:
   r=await self.client.post('/mobile/tracker',json={'date':f'2026-12-0{day}','habits':{'daily':{key:flag}}})
   self.assertEqual(r.status_code,200,r.text)
  await self.client.post(path,json={'id':key,'active':False})
  self.assertFalse(next(x for x in (await self.client.get(path)).json() if x['id']==key)['active'])
  await add('Чтение')
  self.assertTrue(next(x for x in (await self.client.get(path)).json() if x['id']==key)['active'])
  self.assertEqual([r['habits']['daily'][key] for r in (await self.client.get('/mobile/tracker')).json()],[False,True])
  await self.pool.execute("INSERT INTO users(id,name,referral_code) VALUES($1,'QA Other','other')",self.uid+1)
  other={'Authorization':'Bearer '+api.make_mobile_token(self.uid+1)}
  self.assertFalse(any(x['active'] or x['id']==key for x in (await self.client.get(path,headers=other)).json()))
  self.assertEqual((await self.client.post(path,json={'id':key,'active':True},headers=other)).status_code,404)
  for invalid in [{'id':'tasks'},{'name':'   '},{'name':'a'*61},{'name':'a','id':'fajr'},{'id':'fajr','user_id':1}]:
   self.assertIn((await self.client.post(path,json={**invalid,'active':True})).status_code,[400,404,422])
  for method in ('GET','POST'):
   self.assertIn((await self.client.request(method,path,headers={'Authorization':'Bearer invalid'})).status_code,[401,403])

 async def test_tracker_concurrent_independent_marks_and_uncheck(self):
  async def mark(bucket, key, value=True):
   response=await self.client.post('/mobile/tracker',json={'date':'2026-12-01','habits':{bucket:{key:value}}})
   self.assertEqual(response.status_code,200,response.text)
  await asyncio.gather(*(mark('daily',str(i)) for i in range(40)))
  await mark('namaz','fajr');await mark('daily','0',False)
  records=(await self.client.get('/mobile/tracker')).json()
  self.assertEqual(len(records),1)
  self.assertEqual(len(records[0]['habits']['daily']),40)
  self.assertFalse(records[0]['habits']['daily']['0'])
  self.assertTrue(records[0]['habits']['namaz']['fajr'])
  other=await self.client.get('/mobile/tracker',headers={'Authorization':'Bearer '+api.make_mobile_token(self.uid+1)})
  self.assertEqual(other.json(),[])
 async def test_tracker_rejects_bad_date_bucket_and_limit(self):
  for data in [{'date':'bad','habits':{}},{'date':'2026-12-01','habits':{'unknown':{'x':True}}}]:
   self.assertEqual((await self.client.post('/mobile/tracker',json=data)).status_code,400)
  self.assertEqual((await self.client.get('/mobile/tracker?days=-1')).status_code,400)
 async def test_signed_telegram_and_pwa_share_tracker_identity(self):
  import json,hmac,hashlib,time
  from urllib.parse import urlencode
  await self.participant()
  token_before=api.BOT_TOKEN;api.BOT_TOKEN='synthetic-test-bot-secret'
  try:
   data={'auth_date':str(int(time.time())),'user':json.dumps({'id':self.uid})}
   check='\n'.join(f'{k}={v}' for k,v in sorted(data.items()))
   key=hmac.new(b'WebAppData',api.BOT_TOKEN.encode(),hashlib.sha256).digest()
   data['hash']=hmac.new(key,check.encode(),hashlib.sha256).hexdigest()
   auth=await self.client.post('/mobile/auth/telegram-webapp',json={'init_data':urlencode(data)})
   self.assertEqual(auth.status_code,200,auth.text)
   headers={'Authorization':'Bearer '+auth.json()['access_token']}
   await self.client.post('/mobile/tracker',json={'date':'2026-12-01','habits':{'namaz':{'fajr':True}}})
   telegram=(await self.client.get('/mobile/tracker',headers=headers)).json()
   self.assertTrue(telegram[0]['habits']['namaz']['fajr'])
   await self.client.post('/mobile/tracker',headers=headers,json={'date':'2026-12-01','habits':{'namaz':{'fajr':False},'daily':{'quran':True}}})
   pwa=(await self.client.get('/mobile/tracker')).json()
   self.assertFalse(pwa[0]['habits']['namaz']['fajr']);self.assertTrue(pwa[0]['habits']['daily']['quran'])
   denied=await self.client.post('/mobile/auth/telegram-webapp',json={'init_data':urlencode({**data,'user':json.dumps({'id':self.uid+1})})})
   self.assertEqual(denied.status_code,401)
  finally: api.BOT_TOKEN=token_before
 async def test_profile_exposes_sparse_confirmed_step_identities(self):
  await self.participant()
  await self.pool.execute("INSERT INTO week_acks(user_id,level,week,acked_at) VALUES($1,'А',1,NOW()),($1,'А',3,NOW()),($1,'Б',1,NOW())",self.uid)
  program=(await self.client.get('/mobile/profile')).json()['program']
  self.assertEqual(program['weeks_completed'],3)
  self.assertEqual(program['acknowledged_steps'],[{'level':'А','week':1},{'level':'А','week':3},{'level':'Б','week':1}])
 async def test_tracker_scopes_carry_uncheck_and_week_reset_without_phantom_days(self):
  async def save(day,habits):
   response=await self.client.post('/mobile/tracker',json={'date':day,'habits':habits})
   self.assertEqual(response.status_code,200,response.text)
  await save('2026-11-30',{'weekly':{'lesson':True},'onetime':{'letter':True}})
  async def read(day):
   return next(r for r in (await self.client.get('/mobile/tracker',params={'days':1,'day':day})).json() if r['date']==day)['habits']
  day=await read('2026-12-01');self.assertTrue(day['weekly']['lesson']);self.assertTrue(day['onetime']['letter'])
  self.assertEqual(day['daily'],{})
  await save('2026-12-02',{'weekly':{'lesson':False},'onetime':{'letter':False}})
  day=await read('2026-12-03');self.assertFalse(day['weekly']['lesson']);self.assertFalse(day['onetime']['letter'])
  day=await read('2026-12-07');self.assertEqual(day['weekly'],{});self.assertFalse(day['onetime']['letter'])
  self.assertEqual(await self.pool.fetchval('SELECT COUNT(*) FROM tracker_records'),2)
  self.assertEqual((await self.client.get('/mobile/tracker?day=bad')).status_code,400)

 async def test_missing_failed_partial_and_wrong_skill_quiz_never_advance(self):
  await self.participant()
  questions=api._load_quiz('Б',2)['III']
  wrong=[(q['correct']+1)%len(q['opts']) for q in questions]
  for answers in [None, [], wrong, [questions[0]['correct']], [True]*len(questions)]:
   payload={'level':'Б','week':2}
   if answers is not None:payload['answers']=answers
   response=await self.client.post('/mobile/week-ack',json=payload)
   self.assertIn(response.status_code,[403,422])
  self.assertEqual((await self.client.get('/mobile/participant')).json()['week'],2)
  self.assertEqual(await self.pool.fetchval('SELECT COUNT(*) FROM week_acks'),0)
  answers=[q['correct'] for q in questions];answers[0]=(answers[0]+1)%len(questions[0]['opts'])
  response=await self.client.post('/mobile/week-ack',json={'level':'Б','week':2,'answers':answers})
  self.assertEqual(response.status_code,200)
  self.assertEqual((await self.client.get('/mobile/participant')).json()['week'],3)

 async def test_future_lesson_and_quiz_are_locked_on_server(self):
  await self.participant()
  for route in ['content','quiz']:
   self.assertEqual((await self.client.get(f'/mobile/{route}/В/8')).status_code,403)
   self.assertEqual((await self.client.get(f'/mobile/{route}/Б/2')).status_code,200)
   self.assertEqual((await self.client.get(f'/mobile/{route}/А/1')).status_code,200)


 async def test_journey_private_read_only_history_and_calendar(self):
  await api._run_migrations()
  await self.participant('В',8)
  await self.participant('Г',8,False)
  today=await self.pool.fetchval("SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Moscow')::date")
  yesterday=today-timedelta(days=1)
  first=today-timedelta(days=13)
  other=self.uid+1
  await self.pool.execute("INSERT INTO users(id) VALUES($1)",other)
  await self.pool.execute("UPDATE users SET referral_code=NULL WHERE id=$1",self.uid)
  await self.pool.execute("""INSERT INTO week_acks(user_id,level,week) VALUES
   ($1,'В',1),($1,'А',1),($1,'Б',8),($1,'А',7),($1,'Д',1),($1,'Г',9),($1,'Б',0),($2,'Г',8)""",self.uid,other)
  await self.pool.executemany('INSERT INTO tracker_records(user_id,date,habits) VALUES($1,$2,$3)',[
   (self.uid,first-timedelta(days=1),{'tasks':{'0':True,'1':False}}),
   (self.uid,first,{'weekly':{'a':True},'onetime':{'b':True},'tasks':{'0':True}}),
   (self.uid,yesterday,{'namaz':{'1':False},'tasks':{'0':False}}),
   (self.uid,today,{'namaz':{'1':True,'2':True,'3':False},'daily':{'quran':True,'extra':1},
                    'weekly':['invalid'],'onetime':None,'tasks':{'В:8:III:0':True,'0':False,'1':'true'}}),
   (other,today,{'tasks':{'0':True}})])
  await self.pool.execute("""INSERT INTO mobile_practice(user_id,date,step,skill,variant,status,answer,obstacle,next)
   VALUES ($1,$3,22,'III',0,'continuing','','private','secret'),($1,$3,20,'III',0,'done','private','',''),
          ($1,$3,21,'III',0,'done','secret','',''),($1,$4,12,'I',1,'stuck','','private',''),
          ($1,$4::date-1,11,'I',1,'done','old','',''),($1,$3::date+1,8,'II',0,'done','future','',''),
          ($2,$3,1,'I',0,'done','other','','')""",self.uid,other,today,first)
  await self.pool.execute("""INSERT INTO muhasaba_logs(user_id,created_at) VALUES
   ($1,($3::date + TIME '20:59:59') AT TIME ZONE 'UTC'),($1,($3::date + TIME '21:00') AT TIME ZONE 'UTC'),
   ($1,($3::date + TIME '22:00') AT TIME ZONE 'UTC'),($1,NOW()-INTERVAL '40 days'),($2,NOW())""",self.uid,other,yesterday)
  await self.pool.execute("""INSERT INTO wheel_records(user_id,created_at,scores) VALUES
   ($1,NOW()-INTERVAL '50 days','{"old":1}'),($1,($3::date+TIME '20:59:59') AT TIME ZONE 'UTC','{"Намаз":7}'),
   ($1,($3::date+TIME '21:00') AT TIME ZONE 'UTC','{"Намаз":8,"Семья":10,"invalid":true}'),
   ($1,NOW(),'{"bad":11,"other":"5"}'),($1,NOW(),'[]'),($2,NOW(),'{"other":3}')""",
   self.uid,other,yesterday)
  tables=('users','participants','week_acks','tracker_records','muhasaba_logs','mobile_practice','wheel_records')
  async def snapshot():
   return [await self.pool.fetch('SELECT * FROM '+table) for table in tables]
  before=await snapshot()
  r=await self.client.get('/mobile/journey',params={'user_id':other,'tg_id':other})
  self.assertEqual(r.status_code,200,r.text)
  self.assertEqual(r.headers['cache-control'],'private, no-store')
  days=[dict(date=(first+timedelta(days=i)).isoformat(),namaz=0,daily=0,weekly=0,onetime=0,
             tasks=0,reflections=0,done=0,continuing=0,stuck=0) for i in range(14)]
  days[0].update(weekly=1,onetime=1,tasks=1,stuck=1)
  days[-2].update(reflections=1)
  days[-1].update(namaz=2,daily=1,tasks=1,reflections=2,done=2,continuing=1)
  self.assertEqual(r.json(),dict(today=today.isoformat(),step=22,active=True,skill='III',completed=[1,14,15],
                                 tasks=3,tracker_days=4,reflections=4,days=days,
                                 wheel=[dict(date=today.isoformat(),scores={'Намаз':8,'Семья':10}),
                                        dict(date=yesterday.isoformat(),scores={'Намаз':7})]))
  self.assertEqual(await snapshot(),before)

 async def test_journey_auth_inactive_and_legacy_utc(self):
  async with httpx.AsyncClient(transport=httpx.ASGITransport(app=api.app),base_url='http://test') as anonymous:
   for headers in [{},{'Authorization':'Bearer '+api.make_token(self.uid,'qa@example.org')}]:
    self.assertIn((await anonymous.get('/mobile/journey',headers=headers)).status_code,[401,403])
  self.assertEqual((await self.client.get('/mobile/journey')).status_code,404)
  await api._run_migrations()
  await self.participant('Г',8,False)
  await self.pool.execute("""ALTER TABLE muhasaba_logs ALTER COLUMN created_at TYPE TIMESTAMP;
   ALTER TABLE wheel_records ALTER COLUMN created_at TYPE TIMESTAMP;""")
  today=await self.pool.fetchval("SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Moscow')::date")
  yesterday=today-timedelta(days=1)
  await self.pool.execute("""INSERT INTO muhasaba_logs(user_id,created_at)
   VALUES($1,$2::date+TIME '20:59:59'),($1,$2::date+TIME '21:00')""",self.uid,yesterday)
  await self.pool.execute("""INSERT INTO wheel_records(user_id,created_at,scores)
   VALUES($1,$2::date+TIME '21:00','{"iman":9}')""",self.uid,yesterday)
  data=(await self.client.get('/mobile/journey')).json()
  self.assertEqual((data['step'],data['active'],data['completed'],data['tracker_days']),(30,False,[],0))
  self.assertEqual(data['wheel'],[dict(date=today.isoformat(),scores={'iman':9})])
  self.assertEqual([d['reflections'] for d in data['days']],[0]*12+[1,1])

 async def test_journey_uses_one_read_only_snapshot_during_concurrent_changes(self):
  await api._run_migrations()
  await self.participant('А',1)
  current=api._current_program
  async def concurrent_ack(conn,user_id):
   p=await current(conn,user_id)
   self.assertEqual(await conn.fetchval("SHOW transaction_read_only"),'on')
   self.assertEqual(await conn.fetchval("SHOW transaction_isolation"),'repeatable read')
   async with self.pool.acquire() as writer, writer.transaction():
    await writer.execute("INSERT INTO week_acks(user_id,level,week) VALUES($1,'А',1)",self.uid)
    await writer.execute("UPDATE participants SET week=2 WHERE user_id=$1",self.uid)
   return p
  with patch.object(api,'_current_program',concurrent_ack):
   before=(await self.client.get('/mobile/journey')).json()
  after=(await self.client.get('/mobile/journey')).json()
  self.assertEqual((before['step'],before['completed'],before['wheel']),(1,[],[]))
  self.assertEqual((after['step'],after['completed']),(2,[1]))

 async def practice_entry(self):
  await api._run_migrations()
  await self.participant()
  today=await self.pool.fetchval("SELECT (clock_timestamp() AT TIME ZONE 'Europe/Moscow')::date")
  return dict(date=today.isoformat(),step=8,skill='III',revision=0,variant=0,status='stuck',
              reason=0,answer='',obstacle='',next='')

 async def test_practice_is_private_and_does_not_touch_progress_or_marks(self):
  entry=await self.practice_entry()
  await self.pool.execute("INSERT INTO week_acks(user_id,level,week,acked_at) VALUES($1,'А',3,NOW())",self.uid)
  await self.pool.execute("INSERT INTO tracker_records(user_id,date,habits,updated_at) VALUES($1,CURRENT_DATE,$2,NOW())",
                          self.uid,{'tasks':{'Б:2:III:0':True,'0':False},'daily':{'quran':False}})
  tables=('users','participants','week_acks','tracker_records','muhasaba_logs','task_completions','diag_results')
  async def snapshot():
   return [await self.pool.fetch('SELECT * FROM '+table) for table in tables]
  before=await snapshot()
  r=await self.client.post('/mobile/practice',json=entry)
  self.assertEqual(r.status_code,200,r.text)
  self.assertIn('no-store',r.headers['cache-control'])
  self.assertEqual(r.json()['entries'],[{**entry,'revision':1}])
  await api._run_migrations()  # Idempotent restart.
  for revision,fields in [(1,dict(status='continuing',next='Поговорю после смены')),
                          (2,dict(status='done',answer='Договорились',obstacle='Границы',reason=None))]:
   data={**entry,**fields,'revision':revision}
   response=await self.client.post('/mobile/practice',json=data)
   self.assertEqual(response.status_code,200,response.text)
   self.assertEqual(response.json()['entries'],[{**data,'revision':revision+1}])
  second=await self.client.get('/mobile/practice')
  self.assertEqual(response.json(),second.json())
  self.assertIn('no-store',second.headers['cache-control'])
  self.assertEqual(before,await snapshot())
  await self.pool.execute('INSERT INTO users(id) VALUES($1)',self.uid+1)
  await self.pool.execute("INSERT INTO participants(user_id,level,week,is_active) VALUES($1,'А',1,TRUE)",self.uid+1)
  other={'Authorization':'Bearer '+api.make_mobile_token(self.uid+1)}
  other_read=await self.client.get('/mobile/practice',headers=other,params={'user_id':self.uid})
  self.assertEqual(other_read.json()['entries'],[])
  self.assertEqual(other_read.json()['skill'],'I')
  self.assertEqual((await self.client.post('/mobile/practice',headers=other,json=entry)).status_code,409)
  # Deleting the owner also removes private practice through the foreign key.
  await self.pool.execute('DELETE FROM participants WHERE user_id=$1',self.uid)
  await self.pool.execute('DELETE FROM week_acks WHERE user_id=$1',self.uid)
  await self.pool.execute('DELETE FROM users WHERE id=$1',self.uid)
  self.assertEqual(await self.pool.fetchval('SELECT count(*) FROM mobile_practice'),0)

 async def test_practice_seven_calendar_days_include_earlier_lessons_and_exclude_future(self):
  entry=await self.practice_entry()
  day=date.fromisoformat(entry['date'])
  await self.pool.executemany(
   """INSERT INTO mobile_practice(user_id,date,step,skill,variant,status,answer,obstacle,next)
      VALUES($1,$2,7,'II',0,'done','Итог','','')""",
   [(self.uid,day+timedelta(days=i)) for i in (-7,-6,-1,1)])
  rows=(await self.client.post('/mobile/practice',json=entry)).json()['entries']
  self.assertEqual([(r['date'],r['step']) for r in rows],
                   [(entry['date'],8),((day-timedelta(days=1)).isoformat(),7),((day-timedelta(days=6)).isoformat(),7)])
  await self.pool.execute("UPDATE participants SET week=3 WHERE user_id=$1",self.uid)
  self.assertEqual((await self.client.post('/mobile/practice',json=entry)).status_code,409)
  updated=await self.client.post('/mobile/practice',json={**entry,'step':9})
  self.assertEqual([r['step'] for r in updated.json()['entries']],[9,8,7,7])

 async def test_practice_rejects_wrong_scope_stale_day_or_lesson_and_invalid_data(self):
  self.assertEqual((await self.client.get('/mobile/practice')).status_code,404)
  entry=await self.practice_entry()
  async with httpx.AsyncClient(transport=httpx.ASGITransport(app=api.app),base_url='http://test') as anonymous:
   for headers in [{},{'Authorization':'Bearer '+api.make_token(self.uid,'qa@example.org')}]:
    self.assertIn((await anonymous.get('/mobile/practice',headers=headers)).status_code,[401,403])
    self.assertIn((await anonymous.post('/mobile/practice',headers=headers,json=entry)).status_code,[401,403])
  for fields in [dict(date='2000-01-01'),dict(date='2999-01-01'),dict(step=7),dict(step=9),dict(skill='I'),dict(revision=1)]:
   self.assertEqual((await self.client.post('/mobile/practice',json={**entry,**fields})).status_code,409)
  for fields in [dict(tg_id=self.uid+1),dict(step=True),dict(skill='IV'),dict(revision=-1),dict(variant=2),
                 dict(reason=None),dict(reason=False),dict(status='done',answer='   '),dict(status='continuing'),
                 dict(status='unknown'),dict(answer='a'*301),dict(obstacle='a'*301),dict(next='a'*301),dict(next='\0')]:
   reply=await self.client.post('/mobile/practice',json={**entry,**fields})
   self.assertEqual(reply.status_code,422,fields)
  await self.pool.execute('UPDATE participants SET is_active=FALSE WHERE user_id=$1',self.uid)
  self.assertEqual((await self.client.post('/mobile/practice',json=entry)).status_code,403)
  inactive=(await self.client.get('/mobile/practice')).json()
  self.assertFalse(inactive['active'])
  self.assertEqual((inactive['task'],inactive['entries']),('',[]))

 async def test_practice_concurrent_creation_and_update_never_clobber_another_client(self):
  entry=await self.practice_entry()
  for revision in (0,1):
   attempts=[{**entry,'revision':revision,'status':'done','answer':str(i)} for i in range(8)]
   results=await asyncio.gather(*(self.client.post('/mobile/practice',json=a) for a in attempts))
   self.assertEqual(sorted(r.status_code for r in results),[200]+[409]*7)
   winner=next(r for r in results if r.status_code==200)
   latest=(await self.client.get('/mobile/practice')).json()
   self.assertEqual(winner.json(),latest)
   self.assertEqual(latest['entries'],[{**attempts[results.index(winner)],'revision':revision+1}])


class PracticeTaskTest(unittest.TestCase):
 def test_real_task_selection_for_every_step_and_skill(self):
  for level,number in api.LEVEL_WEEKS.items():
   for week in range(1,number+1):
    for skill in ('I','II','III'):
     tasks=api._load_lesson_content(level,week)['tasks'][skill]
     index=1 if api.LEVEL_OFFSET[level]+week==22 and skill=='II' else 0
     self.assertEqual(api._practice_task(level,week,skill),tasks[index])
  self.assertEqual(api._practice_task('А',1,'missing'),'')
