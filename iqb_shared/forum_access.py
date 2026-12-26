"""One forum entitlement rule for the Telegram bot and the mobile API."""

# Only confirmed purchases of the continuing programme qualify. A forum
# ticket and a separate purchase of Start are not season subscriptions.
ACCESS_SQL = """
SELECT
    (u.forum_start IS TRUE OR EXISTS (
        SELECT 1 FROM bot_payments
        WHERE user_id=u.id AND status='paid' AND tariff_id='forum_27_06'
    )) AS forum,
    EXISTS (
        SELECT 1 FROM bot_payments
        WHERE user_id=u.id AND status='paid'
        AND tariff_id IN ('s1_month', 's1_full', 's3_full')
    ) AS paid_path
FROM users u WHERE u.id=:uid
"""
START_CREDITS_SQL = """
SELECT week, acked_at FROM week_acks
WHERE user_id=:uid AND level='А' AND week BETWEEN 1 AND 6
"""


def start_position(credits, active):
    """Effective Start position for a misplaced season row. Never edit that row."""
    dates = {item["week"]: item["acked_at"] for item in credits}
    missing = next((i for i in range(1, 7) if i not in dates), None)
    return {
        "level": "А", "week": missing or 6,
        "is_active": bool(active and missing),
        "graduated_at": None if missing else dates[6],
        "forum_projection": True,
    }
