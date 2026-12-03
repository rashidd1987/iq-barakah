# IQ Barakah — handoff

## 3 декабря 2026 — исправления parity, GitHub PR #64

По запросу пользователя исправления закоммичены и отправлены в GitHub:
https://github.com/rashidd1987/iq-barakah/pull/64
Ветка codex/iqbarakah-parity-fixes, код cfc852be97d3091c0b2c62006a988f63d8b53ee9.
Рабочий чистый клон: /private/tmp/iqb-parity-github-20261203. Основной workspace содержит исторические несвязанные изменения; их не коммитили и не перезаписывали.

Исправлено: серверный miniapp week-ack до показа успеха; подтверждённый progress/30 и sparse карта; выбор активной программы API/CRM; skill/inactive refresh; true-only streak/calendar и локальная дата; единая weekly/onetime проекция iqb_shared; задания level:week:skill:index; wheel GET/POST и muhasaba API; fallback-контент из API. Старый modular builder больше не перезаписывает canonical ACTIVE/miniapp.html. GitHub дополнен проверенными актуальными опубликованными исходниками API/PWA/CRM/miniapp, от которых ранее отставал main.

Фактические текущие проверки: 34 API теста на изолированной PostgreSQL; 102 CRM теста; PWA typecheck + 6 JS suites; miniapp parity.cjs; sync_curriculum.py --check; production PWA build без localhost8896; git diff --check; graphify update (6226 nodes). Браузер PWA/подписанный synthetic Telegram fixture на реальном API/PG: отметка→miniapp, снятие→PWA, quiz→4/30=13%/следующий шаг, wheel→PWA, muhasaba→DB. Реальная CRM-проекция той же тестовой PG подтвердила 13%, Сезон1/шаг3, false и 5 task marks. Без изменений личных production записей.

Production не обновлён; полный аудит не закрыт. Следующее: проверить CI PR64, затем API/CRM deploy вместе с iqb_shared (для flat CRM package рядом с server.py), затем PWA/miniapp; production MRashidd и два физических устройства. Подробности docs/parity-fixes-2026-12-03.md в ветке. Локальная test PostgreSQL/HTTP использовалась только для synthetic данных.
