"""Shared account projections: reversible unchecks, aliases and private summaries."""
import json
from pathlib import Path
import tempfile
import unittest
from ACTIVE.crm.tests.test_auth_rbac import load_server_module


class AccountSyncTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.server = load_server_module()
        self.server.DATA_DIR = Path(self.temp.name)
        self.server.DB_PATH = Path(self.temp.name) / 'crm.sqlite3'
        self.server.DATABASE_URL = ''
        self.server.initialize_database()
        self.db = self.server.connect()
        self.addCleanup(self.db.connection.close)
        self.db.connection.executescript('''
          CREATE TABLE users(id INTEGER PRIMARY KEY,name TEXT,username TEXT,language_code TEXT,
            created_at TEXT,referral_code TEXT,referred_by INTEGER);
          CREATE TABLE tracker_records(user_id INTEGER,date TEXT,habits TEXT);
          CREATE TABLE wheel_records(id INTEGER PRIMARY KEY,user_id INTEGER,scores TEXT,created_at TEXT);
          CREATE TABLE muhasaba_logs(id INTEGER PRIMARY KEY,user_id INTEGER,answers TEXT,created_at TEXT);
        ''')
        for uid, code, parent in [(900001,'SHARED-PARENT',None),(900002,'SHARED-CHILD',900001),(900003,None,900003)]:
            self.db.execute('INSERT INTO users VALUES(?,?,?,?,?,?,?)',
                            (uid,'Synthetic','qa','ru','2026-01-01',code,parent))

    def test_task_counter_matches_tracker_and_clears_stale_legacy_total(self):
        self.db.connection.executescript("""
          CREATE TABLE task_completions(user_id INTEGER,level TEXT,week INTEGER,task_index INTEGER,completed_at TEXT);
          INSERT INTO task_completions VALUES(900001,'А',1,0,'2026-06-01');
          INSERT INTO task_completions VALUES(900001,'А',1,3,'2026-06-01');
        """)
        for uid,day,habits in [(900001,'2026-01-01',{'tasks':{'0':True,'1':False,'Б:2:III:0':True}}),
                               (900001,'2026-12-01',{'tasks':{'Б:2:III:0':True}}),
                               (900002,'2026-01-01',{'tasks':{'0':True}})]:
            self.db.execute('INSERT INTO tracker_records VALUES(?,?,?)',(uid,day,json.dumps(habits)))
        before=[dict(r) for r in self.db.execute('SELECT * FROM tracker_records ORDER BY user_id,date').fetchall()]
        self.server.sync_bot_records(self.db)
        client=self.clients()['900001']
        self.assertEqual(client['tasksDone'],3)
        self.assertEqual(client['legacyTasksDone'],2)
        progress=next(p for p in self.server.read_collection(self.db,'learning_progress') if str(p['clientId'])=='900001')
        self.assertEqual(progress['tasksDone'],3)
        self.assertEqual([dict(r) for r in self.db.execute('SELECT * FROM tracker_records ORDER BY user_id,date').fetchall()],before)
        self.db.execute("UPDATE tracker_records SET habits=? WHERE user_id=900001",(json.dumps({'tasks':{'0':False}}),))
        self.server.sync_bot_records(self.db)
        self.assertEqual(self.clients()['900001']['tasksDone'],0)
        self.assertEqual(self.clients()['900001']['legacyTasksDone'],2)
        self.assertEqual(self.clients()['900001']['progress'],client['progress'])

    def test_learning_history_is_read_only_and_never_infers_skill(self):
        self.db.connection.executescript("""
          CREATE TABLE week_acks(user_id INTEGER,level TEXT,week INTEGER,acked_at TEXT);
          CREATE TABLE task_completions(user_id INTEGER,level TEXT,week INTEGER,task_index INTEGER,completed_at TEXT);
          INSERT INTO week_acks VALUES(900001,'А',6,'2026-07-31');
          INSERT INTO task_completions VALUES(900001,'А',6,0,'2026-07-31');
        """)
        self.db.execute('INSERT INTO tracker_records VALUES(?,?,?)', (900001,'2026-07-31',json.dumps({'tasks':{'0':False}})))
        before=self.db.execute('SELECT habits FROM tracker_records').fetchone()['habits']
        history=self.server.bot_learning_history(self.db)['900001']['learningHistory']
        self.assertEqual(len(history),2)
        task=next(row for row in history if row['kind']=='task')
        self.assertEqual(task['skill'],'')
        self.assertEqual((task['level'],task['week'],task['taskIndex']),('А',6,0))
        self.assertEqual(self.db.execute('SELECT habits FROM tracker_records').fetchone()['habits'],before)
        self.db.execute("ALTER TABLE task_completions ADD COLUMN skill TEXT")
        self.db.execute("UPDATE task_completions SET skill='II'")
        task=next(row for row in self.server.bot_learning_history(self.db)['900001']['learningHistory'] if row['kind']=='task')
        self.assertEqual(task['skill'],'II')
        self.assertNotIn('900002', self.server.bot_learning_history(self.db))

    def clients(self):
        return {str(c['id']): c for c in self.server.read_collection(self.db,'clients')}

    def test_canonical_referrals_legacy_links_and_removed_parent(self):
        s=self.server
        s.upsert_record(self.db,'clients',{'id':900001,'referralCode':'LEGACY-CUSTOM'})
        s.upsert_record(self.db,'clients',{'id':'site-qa','referredBy':'LEGACY-CUSTOM','paid':0})
        s.sync_bot_records(self.db)
        c=self.clients()
        self.assertEqual(c['900001']['referralCode'],'SHARED-PARENT')
        self.assertEqual(c['900002']['referredBy'],'SHARED-PARENT')
        self.assertEqual(c['900003']['referredBy'],'')
        card=s.referral_card_from_state(c['900001'],list(c.values()),[])
        self.assertEqual(card['stats']['invited'],2)
        s.sync_bot_records(self.db)
        self.assertEqual(self.clients()['900001']['referralAliases'],c['900001']['referralAliases'])
        self.db.execute('UPDATE users SET referred_by=NULL WHERE id=900002')
        s.sync_bot_records(self.db)
        self.assertEqual(self.clients()['900002']['referredBy'],'')
        self.assertEqual(s.referral_card_from_state(self.clients()['900001'],list(self.clients().values()),[])['stats']['invited'],1)

    def test_deeds_use_all_history_and_decrease_on_uncheck(self):
        for day in range(1,32):
            self.db.execute('INSERT INTO tracker_records VALUES(?,?,?)',
                            (900001,f'2026-01-{day:02}',json.dumps({'daily':{'deed':day==1}})))
        self.server.sync_bot_records(self.db)
        c=self.clients()['900001']
        self.assertEqual(len(c['trackerRecords']),31)
        self.assertEqual(c['trackerDays'],31)
        self.assertEqual(c['deeds'],1)
        self.db.execute('UPDATE tracker_records SET habits=? WHERE date=?',
                        (json.dumps({'daily':{'deed':False}}),'2026-01-01'))
        self.server.sync_bot_records(self.db)
        self.assertEqual(self.clients()['900001']['deeds'],0)
        p=next(p for p in self.server.read_collection(self.db,'learning_progress') if p['clientId']==900001)
        self.assertEqual(p['goodDeeds'],0)

    def test_activity_summaries_latest_record_and_privacy(self):
        for row in [(1,900001,{'Вера (Иман)':4},'2026-12-01'),(2,900001,{'Вера (Иман)':8},'2026-12-02')]:
            self.db.execute('INSERT INTO wheel_records VALUES(?,?,?,?)',(row[0],row[1],json.dumps(row[2]),row[3]))
        for uid in [900001,900001,900002]:
            self.db.execute('INSERT INTO muhasaba_logs(user_id,answers,created_at) VALUES(?,?,?)',
                            (uid,'PRIVATE-REFLECTION-DO-NOT-PROJECT','2026-12-02'))
        self.server.sync_bot_records(self.db)
        c=self.clients()
        self.assertEqual(c['900001']['wheelScores'],{'Вера (Иман)':8})
        self.assertEqual(c['900001']['muhasabaCount'],2)
        self.assertEqual(c['900002']['muhasabaCount'],1)
        self.assertIsNone(c['900002']['wheelScores'])
        self.assertTrue(c['900003']['muhasabaAvailable'])
        self.assertEqual(c['900003']['muhasabaCount'],0)
        self.assertNotIn('PRIVATE-REFLECTION',json.dumps(c))
        self.db.execute('DELETE FROM wheel_records WHERE user_id=900001')
        self.db.execute('DELETE FROM muhasaba_logs WHERE user_id=900001')
        self.server.sync_bot_records(self.db)
        self.assertIsNone(self.clients()['900001']['wheelScores'])
        self.assertEqual(self.clients()['900001']['muhasabaCount'],0)

    def test_missing_activity_sources_are_explicit(self):
        self.db.execute('DROP TABLE wheel_records')
        self.db.execute('DROP TABLE muhasaba_logs')
        self.server.sync_bot_records(self.db)
        c=self.clients()['900001']
        self.assertFalse(c['wheelAvailable'])
        self.assertFalse(c['muhasabaAvailable'])
        self.assertIsNone(c['muhasabaCount'])
