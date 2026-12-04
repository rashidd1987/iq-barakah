"""Optional parity proof on disposable PostgreSQL, never production."""
import json
import os
from pathlib import Path
import tempfile
import unittest
import uuid
from ACTIVE.crm.tests.test_auth_rbac import load_server_module


@unittest.skipUnless(os.environ.get('IQB_TEST_PG_DSN'),'Disposable PostgreSQL DSN required')
class AccountPostgresTest(unittest.TestCase):
    def test_shared_referral_deed_wheel_and_muhasaba_projection(self):
        import psycopg
        from psycopg.conninfo import make_conninfo
        schema='iqb_account_'+uuid.uuid4().hex
        dsn=os.environ['IQB_TEST_PG_DSN']
        with psycopg.connect(dsn,autocommit=True) as admin:
            admin.execute('CREATE SCHEMA '+schema)
        try:
            with tempfile.TemporaryDirectory() as temp:
                s=load_server_module()
                s.DATA_DIR=Path(temp)
                s.BOOTSTRAP_CREDENTIALS_PATH=s.DATA_DIR/'bootstrap.txt'
                s.DEMO_BOOTSTRAP=False
                s.DATABASE_URL=make_conninfo(dsn,options='-csearch_path='+schema)
                s.initialize_database()
                with s.connect() as db:
                    db.execute('CREATE TABLE users(id BIGINT PRIMARY KEY,name TEXT,username TEXT,language_code TEXT,created_at TIMESTAMPTZ,referral_code TEXT,referred_by BIGINT)')
                    db.execute('CREATE TABLE tracker_records(user_id BIGINT,date DATE,habits JSONB)')
                    db.execute('CREATE TABLE wheel_records(id SERIAL PRIMARY KEY,user_id BIGINT,scores JSONB,created_at TIMESTAMPTZ)')
                    db.execute('CREATE TABLE muhasaba_logs(id SERIAL PRIMARY KEY,user_id BIGINT,answers JSONB,created_at TIMESTAMPTZ)')
                    for uid,code,parent in [(900001,'PG-PARENT',None),(900002,'PG-CHILD',900001)]:
                        db.execute('INSERT INTO users VALUES(?,?,?,?,?,?,?)',(uid,'Synthetic','qa','ru','2026-12-01',code,parent))
                    db.execute('INSERT INTO tracker_records VALUES(?,?,?)',(900001,'2026-12-01',json.dumps({'daily':{'deed':True},'namaz':{'fajr':False},'tasks':{'0':True,'Б:2:III:0':True,'1':False}})))
                    db.execute('INSERT INTO wheel_records(user_id,scores,created_at) VALUES(?,?,?)',(900001,json.dumps({'Вера (Иман)':8}),'2026-12-02'))
                    db.execute('INSERT INTO muhasaba_logs(user_id,answers,created_at) VALUES(?,?,?)',(900001,'[{"a":"PRIVATE-FIXTURE"}]','2026-12-02'))
                    s.sync_bot_records(db)
                    clients=s.read_collection(db,'clients');c=next(c for c in clients if c['id']==900001)
                    self.assertEqual(s.referral_card_from_state(c,clients,[])['stats']['invited'],1)
                    self.assertEqual(c['deeds'],1)
                    self.assertEqual(c['tasksDone'],2)
                    self.assertEqual(c['wheelScores'],{'Вера (Иман)':8})
                    self.assertEqual(c['muhasabaCount'],1)
                    self.assertNotIn('PRIVATE-FIXTURE',json.dumps(clients))
                    db.execute('UPDATE tracker_records SET habits=?',(json.dumps({'daily':{'deed':False},'namaz':{'fajr':False},'tasks':{'0':False,'Б:2:III:0':True}}),))
                    s.sync_bot_records(db)
                    c=next(c for c in s.read_collection(db,'clients') if c['id']==900001)
                    self.assertEqual(c['deeds'],0)
                    self.assertEqual(c['tasksDone'],1)
                    self.assertFalse(c['trackerRecords'][0]['habits']['namaz']['fajr'])
        finally:
            with psycopg.connect(dsn,autocommit=True) as admin:
                admin.execute('DROP SCHEMA '+schema+' CASCADE')
