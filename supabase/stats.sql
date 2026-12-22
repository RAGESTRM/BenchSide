-- How many people use BenchSide. Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Only you can run this: it reads auth.users, which the app itself can never see.
-- Counts people who signed in. Anyone using the app without an account is not here.
select
  count(*)                                                               as signed_up,
  count(*) filter (where u.created_at > now() - interval '7 days')       as new_this_week,
  count(*) filter (where u.created_at > now() - interval '30 days')      as new_this_month,
  count(*) filter (where s.seen > now() - interval '7 days')             as active_this_week,
  count(*) filter (where s.seen > now() - interval '30 days')            as active_this_month
from auth.users u
left join (
  select user_id, max(coalesce(refreshed_at at time zone 'utc', updated_at, created_at)) as seen
  from auth.sessions group by user_id
) s on s.user_id = u.id;
