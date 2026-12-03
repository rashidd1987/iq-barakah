#!/usr/bin/env python3
"""Validate the durable CRM product history event stream."""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
EVENTS_PATH = ROOT / "product-history" / "events.jsonl"


class ProductHistoryTest(unittest.TestCase):
    def load_events(self) -> list[dict]:
        events = []
        for line_number, line in enumerate(EVENTS_PATH.read_text(encoding="utf-8").splitlines(), 1):
            if not line.strip():
                continue
            with self.subTest(line=line_number):
                event = json.loads(line)
                self.assertIsInstance(event, dict)
                events.append(event)
        return events

    def test_events_jsonl_has_unique_ids_and_required_router_fields(self):
        events = self.load_events()
        ids = [event.get("id") for event in events]
        self.assertEqual(len(ids), len(set(ids)), "events.jsonl contains duplicate event ids")

        required_fields = {
            "id",
            "timestamp",
            "type",
            "title",
            "summary",
            "status",
            "areas",
            "files",
            "evidence",
            "verification",
            "next",
            "privacy",
        }
        for event in events:
            with self.subTest(event=event.get("id")):
                missing = sorted(required_fields - set(event))
                self.assertFalse(missing, f"missing fields: {missing}")
                self.assertTrue(str(event["id"]).startswith("iqb-crm-"))
                self.assertIsInstance(event["areas"], list)
                self.assertIsInstance(event["files"], list)
                self.assertIsInstance(event["evidence"], list)
                self.assertIsInstance(event["verification"], list)
                self.assertIsInstance(event["next"], list)

    def test_related_event_ids_point_to_existing_events(self):
        events = self.load_events()
        known_ids = {event["id"] for event in events}
        for event in events:
            for related_id in event.get("related_event_ids", []):
                with self.subTest(event=event["id"], related_id=related_id):
                    self.assertIn(related_id, known_ids)


if __name__ == "__main__":
    unittest.main()
