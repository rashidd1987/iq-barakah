"""Check the shipped banks with the actual pass rule, not just sample statistics."""
import unittest
from pathlib import Path
from runpy import run_path
from iqb_shared.quiz import quiz_passed

get_test = run_path(str(Path(__file__).parents[1] / "services/step_tests.py"))["get_test"]


class QuizBankTests(unittest.TestCase):
    def test_balanced_answers_and_unique_scenarios(self):
        prompts = set()
        for level, count in zip("АБВГ", (6, 8, 8, 8)):
            for step in range(1, count + 1):
                for skill in ("I", "II", "III"):
                    with self.subTest(level=level, step=step, skill=skill):
                        rows = get_test(level, step, skill)
                        self.assertEqual(len(rows), 3)
                        ids = [q["correct"] for q in rows]
                        self.assertTrue(quiz_passed(rows, ids))
                        self.assertEqual(len(set(ids)), 3)
                        for q in rows:
                            self.assertEqual(len(q["opts"]), 4)
                            self.assertEqual(len(set(q["opts"])), 4)
                            self.assertNotIn(q["q"], prompts)
                            prompts.add(q["q"])
                        for i in range(4):
                            self.assertFalse(quiz_passed(rows, [i, i, i]))
                        for extreme in (max, min):
                            # Count ties in favour of the guess, regardless of display order.
                            matches = sum(len(q["opts"][q["correct"]]) == extreme(map(len, q["opts"])) for q in rows)
                            self.assertLess(matches, 2)
        self.assertEqual(len(prompts), 270)
