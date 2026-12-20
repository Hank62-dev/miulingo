-- Admin accounts never get study reminders, even from a browser that was switched on earlier.
create or replace function private.due_reminders()
returns setof uuid
language sql stable security definer set search_path = '' as $$
  select r.user_id
  from private.study_reminders r
  join public.profiles p on p.id = r.user_id
  cross join (select now() at time zone 'Asia/Ho_Chi_Minh' as t) vn
  where r.last_sent_on is distinct from vn.t::date
    and p.role is distinct from 'admin'
    and p.last_study_date is distinct from vn.t::date
    and vn.t - (vn.t::date + r.remind_at) between interval '0' and interval '2 hours'
    and exists (select 1 from private.push_devices d where d.user_id = r.user_id)
    and not exists (select 1 from private.account_locks l where l.user_id = r.user_id and (l.until is null or l.until > now()));
$$;
