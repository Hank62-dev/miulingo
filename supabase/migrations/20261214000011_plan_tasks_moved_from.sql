-- A task the learner missed is moved to a later study day; this keeps the day it was first due.
alter table public.plan_tasks add column moved_from date;
