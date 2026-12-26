"""Run only inside the transaction that first credits Start step six."""
START_OFFER_SQL = """
INSERT INTO bot_settings (key, value)
SELECT 's1_offer_at:' || CAST(CAST(:uid AS bigint) AS text),
       CAST(CAST(EXTRACT(EPOCH FROM CURRENT_TIMESTAMP) AS bigint) + 172800 AS text)
WHERE EXISTS (SELECT 1 FROM week_acks WHERE user_id=CAST(:uid AS bigint) AND level='А' AND week=6)
  AND NOT EXISTS (
    SELECT 1 FROM bot_payments WHERE user_id=CAST(:uid AS bigint) AND status='paid'
    AND tariff_id IN ('s1_month', 's1_full', 's3_full')
  )
ON CONFLICT (key) DO NOTHING
RETURNING value
"""
