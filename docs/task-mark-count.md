# Task mark count contract

`program.tasks_completed` and CRM `tasksDone` count true task marks across all stored tracker dates. Identity is (user, date, original task key). Repeated practice on another day counts again. False and missing marks count zero. Old numeric keys remain separate from scoped keys: no unprovable identity is inferred.

The implementation is `iqb_shared.tracker.count_task_marks`. Both services read original records, never projected weekly/lifetime habits, and never a truncated client page. PWA and miniapp render the API value as «отметок заданий».

`task_completions` is a different, incomplete legacy event source. Its count remains `legacy_tasks_completed` / `legacyTasksDone`; CRM completion history remains available. It is not added to the mark total, avoiding unsupported double counting.

There is no source migration or write: tracker_records, task_completions, week_acks and participants are unchanged. CRM derived projections refresh normally. Lesson progress and quiz gates are unrelated to this metric.
