# IQ Barakah CRM Scope

- Work only inside `ACTIVE/crm/` unless the user explicitly requests an integration change elsewhere.
- Do not modify `bot/`, `bot_v2/`, `ACTIVE/bot_v2/`, `miniapp/`, or `ACTIVE/miniapp/` without explicit approval.
- Preserve user changes and unrelated dirty working-tree files.
- After every meaningful CRM change:
  1. Update `product-history/TIMELINE.md`.
  2. Append one valid JSON object to `product-history/events.jsonl`.
  3. Update `product-history/CURRENT_STATE.md` when capabilities, architecture, integrations, risks, or next steps change.
  4. Add an entry to `product-history/DECISIONS.md` when a product or technical decision is made.
  5. Add screenshots or other evidence to `product-history/assets/` when the visible product changes substantially.
  6. Run relevant checks and record their result in the event.
  7. Run `graphify update .` from the repository root.
- Never put secrets, passwords, access tokens, personal payment details, or private client data in the product history.
- Treat `product-history/events.jsonl` as the machine-readable source for the future AI router.
