"""Project sparse daily edits into daily, calendar-week and lifetime habits.

No database backfill: original records and explicit false values remain intact.
History is as-of the selected calendar day; a later uncheck does not rewrite the past.
"""
from datetime import date, timedelta

BUCKETS = ('namaz', 'daily', 'weekly', 'onetime', 'tasks')


def project_tracker(records, selected_day=None):
    by_date = {}
    for record in records:
        key = str(record['date'])
        habits = record['habits'] if isinstance(record['habits'], dict) else {}
        by_date[key] = {bucket: {str(k): v for k, v in habits.get(bucket, {}).items() if type(v) is bool}
                        if isinstance(habits.get(bucket), dict) else {} for bucket in BUCKETS}
    if selected_day:
        by_date.setdefault(str(selected_day), {bucket: {} for bucket in BUCKETS})
    weekly, onetime, week_key = {}, {}, None
    result = []
    for key, habits in sorted(by_date.items()):
        day = date.fromisoformat(key)
        monday = day - timedelta(days=day.weekday())
        if monday != week_key:
            weekly, week_key = {}, monday
        weekly.update(habits['weekly'])
        onetime.update(habits['onetime'])
        result.append({'date': key, 'habits': {**habits, 'weekly': dict(weekly), 'onetime': dict(onetime)}})
    return result


def count_task_marks(records):
    """Count retained daily task checkmarks, never legacy completion events.

    Date + stored task key is the identity. Explicit false removes a mark from
    the total; absent/invalid data is not a completion. No source data is changed.
    """
    by_date = {str(record['date']): record.get('habits') for record in records}
    return sum(value is True
               for habits in by_date.values() if isinstance(habits, dict)
               and isinstance(habits.get('tasks'), dict)
               for value in habits['tasks'].values())
