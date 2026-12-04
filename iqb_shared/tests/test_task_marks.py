import copy
import unittest
from iqb_shared.tracker import count_task_marks

class TaskMarksTest(unittest.TestCase):
    def test_strict_booleans_all_dates_and_no_source_mutation(self):
        records = [{'date':'2026-01-01','habits':{'tasks':{'0':True,'1':False,'А:1:I:0':True,'bad':1,'text':'true'}}},
                   {'date':'2026-12-01','habits':{'tasks':{'А:1:I:0':True},'daily':{'quran':True}}}]
        before=copy.deepcopy(records)
        self.assertEqual(count_task_marks(records),3)
        self.assertEqual(records,before)
        records[1]['habits']['tasks']['А:1:I:0']=False
        self.assertEqual(count_task_marks(records),2)
    def test_empty_malformed_and_duplicate_snapshot(self):
        self.assertEqual(count_task_marks([]),0)
        self.assertEqual(count_task_marks([{'date':'2026-01-01','habits':{'tasks':['bad']}}]),0)
        self.assertEqual(count_task_marks([{'date':'2026-01-01','habits':{'tasks':{'0':True}}},
                                         {'date':'2026-01-01','habits':{'tasks':{'0':False}}}]),0)
