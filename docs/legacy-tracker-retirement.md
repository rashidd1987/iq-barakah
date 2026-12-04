# Legacy Telegram tracker snapshot retirement

The Telegram router still receives `save_tracker` WebApp messages from old
clients. Its former upsert replaced the entire current day's habits. A plain
JSON merge would also be unsafe: snapshots do not identify intentional edits,
so an old true value could restore an uncheck made in PWA or the current miniapp.

The legacy action is therefore read-only and rejected with an instruction to
reopen `/cabinet`. No tracker, task completion, acknowledgement or participant
record is written, and no historical data is migrated. `_save_tracker` is removed
rather than left available as an alternate writer.

Current signed miniapp and PWA already use the authenticated `/mobile/tracker`
delta API. Its key merge and explicit false values remain unchanged. Other
WebApp action routes remain unchanged. Non-object JSON and invalid action types
are rejected before dispatch, without logging the payload.

Regression checks execute the actual routing function: snapshots, false values,
malformed data, concurrent stale requests and other action routing. An optional
isolated PostgreSQL check compares tracker/participant/ack/task tables before
and after 20 concurrent legacy requests. No production write is needed to test
this retirement.
