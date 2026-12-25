create table public.putzfee_days (
 day date not null check(day between date '1900-01-01' and date '2200-12-31'),
 slot smallint not null check(slot between 0 and 10),
 value smallint not null check(value in (0,1)),
 primary key(day,slot)
);
alter table public.putzfee_days enable row level security;
revoke all privileges on public.putzfee_days from public, anon, authenticated;
grant select,insert,update on public.putzfee_days to anon;
create policy putzfee_read on public.putzfee_days for select to anon using (true);
create policy putzfee_add on public.putzfee_days for insert to anon with check (true);
create policy putzfee_tick on public.putzfee_days for update to anon using (true) with check (true);
create function public.putzfee_calendar() returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_object_agg(to_char(day,'YYYY-MM-DD'),ticks),'{}'::jsonb)
 from (select d.day, array_agg(coalesce(e.value,0) order by i) ticks
 from (select distinct day from public.putzfee_days) d cross join generate_series(0,9) i
 left join public.putzfee_days e on e.day=d.day and e.slot=i group by d.day) t
$$;
revoke execute on function public.putzfee_calendar() from public,authenticated;
grant execute on function public.putzfee_calendar() to anon;
