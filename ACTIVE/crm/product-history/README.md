# IQ Barakah CRM Product Memory

This directory is the durable memory of the product from idea to production.
It is designed for humans, future Codex sessions, presentations, and an external
AI router.

## Sources of truth

- `TIMELINE.md` - chronological product story.
- `DECISIONS.md` - important product and engineering decisions with reasoning.
- `CURRENT_STATE.md` - what works now, what is demo, risks, and next priorities.
- `events.jsonl` - append-only machine-readable events for an AI router.
- `event-schema.json` - event contract.
- `assets/` - screenshots, diagrams, exports, and visual evidence.

Current CRM memory includes the source-event alert lifecycle, SLA response
discipline, Telegram notification outbox, and integrations dashboard health for
incoming and outgoing operational signals.

## Update rule

Every meaningful product change must create an event and update the relevant
human-readable documents. Events are append-only. Corrections are new events
that reference the corrected event; old history is not silently rewritten.

## Final deliverables

When the product is complete, this memory will be used to produce:

1. A complete written case study.
2. A founder/owner presentation.
3. A visual before-and-after story with screenshots.
4. Architecture and integration diagrams.
5. A product roadmap and lessons learned.
6. A JSONL/JSON knowledge package for the AI router.

## Privacy

Use synthetic identifiers in examples. Do not store secrets or private client
records here.
