create schema putzfee;
revoke all on schema putzfee from public, anon, authenticated;
create table putzfee.config (id boolean primary key check(id), tasks jsonb not null, version int default 1, pass text, failures int default 0, since timestamptz default now());
create table putzfee.calendar (day date primary key, tasks jsonb not null, done jsonb not null default '{}', paid boolean not null default false, removed boolean not null default false, generation uuid not null default gen_random_uuid());
alter table putzfee.config enable row level security;
alter table putzfee.calendar enable row level security;
revoke all on all tables in schema putzfee from public,anon,authenticated;
insert into putzfee.config(id,tasks) values(true,$data$[{"id":"t0","title":"Abstauben","note":"Unten – Sofa, Fernseher, Bar, alle Wandecken und Ofen. Schneekugeln alle 2–3 Wochen.\nOben – Nachttische, alle Wandecken und Jukebox. Ventilatoren von Zeit zu Zeit.","part":1},{"id":"t1","title":"Bad reinigen","note":"Unten – Spiegel, WC, Brünneli, Wände hinter dem WC und neben dem Brünneli. Dusche nach Bedarf.\nOben – Spiegel, WC, Brünneli, Dusche und Wände hinter WC und Brünneli. Badewanne nach Bedarf. Auf jeden Fall staubsaugen.","part":1},{"id":"t2","title":"Küche reinigen","note":"Alles wegstellen, Ablagen und Herd putzen. Brünneli mit Zitronenstein reinigen. Fronten und Griffe sowie die Fronten von Backofen und Steamer abwischen.","part":1},{"id":"t3","title":"Staubsaugen","note":"Alle Räume, Gänge und Bäder unten und oben staubsaugen.","part":2},{"id":"t4","title":"Alle Böden feucht aufnehmen","note":"","part":2},{"id":"t5","title":"Kellertreppe staubsaugen","note":"","part":3},{"id":"t6","title":"Schubladen und Kästli reinigen","note":"In Küche und Bad ausräumen und putzen.","part":3},{"id":"t7","title":"Kühlschrank putzen","note":"","part":3},{"id":"t8","title":"Fenster putzen","note":"","part":3}]$data$::jsonb);
insert into putzfee.calendar(day,tasks,done,paid)
select day,(select tasks from putzfee.config),coalesce(jsonb_object_agg('t'||slot,true) filter(where slot<9 and value=1),'{}'),bool_or(slot=9 and value=1) from public.putzfee_days group by day;

create function public.pf_plan() returns jsonb language sql security definer stable set search_path='' as $$
select jsonb_build_object('tasks',tasks,'version',version,'days',coalesce((select jsonb_object_agg(to_char(day,'YYYY-MM-DD'),to_jsonb(c)-'removed'-'day') from putzfee.calendar c where not removed),'{}')) from putzfee.config
$$;

create function public.pf_edit(d date, k text, checked boolean, gen uuid, ver int) returns jsonb language plpgsql security definer set search_path='' as $$
declare c putzfee.calendar; cfg putzfee.config;
begin
 if d is null or d not between date '1900-01-01' and date '2200-12-31' or k is null or checked is null then raise exception 'input'; end if;
 select * into cfg from putzfee.config for share;
 if gen is null and k<>'remove' then
  if cfg.version is distinct from ver then raise exception 'refresh'; end if;
  insert into putzfee.calendar(day,tasks) values(d,cfg.tasks)
  on conflict(day) do update set removed=false,tasks=excluded.tasks,done='{}',paid=false,generation=gen_random_uuid() where calendar.removed;
 end if;
 select * into c from putzfee.calendar where day=d and not removed for update;
 if not found or (gen is not null and gen<>c.generation) then raise exception 'refresh'; end if;
 if k='remove' and gen is not null then
  update putzfee.calendar set removed=true where day=d;
  return null;
 elsif k='paid' then c.paid:=checked;
 elsif k<>'save' then
  if not exists(select from jsonb_array_elements(c.tasks) x where x->>'id'=k) then raise exception 'task'; end if;
  c.done:=jsonb_set(c.done,array[k],to_jsonb(checked));
 end if;
 update putzfee.calendar set done=c.done,paid=c.paid where day=d;
 return to_jsonb(c)-'removed'-'day';
end $$;

create function public.pf_settings(pw text, items jsonb default null, ver int default null, target date default null, gen uuid default null) returns text language plpgsql security definer set search_path='' as $$
declare cfg putzfee.config;
begin
 select * into cfg from putzfee.config where id for update;
 if cfg.since<now()-interval '10 minutes' then
  update putzfee.config set failures=0,since=now() where id;
 elsif cfg.failures>=8 then return 'locked'; end if;
 if cfg.pass is null or pw is null or octet_length(pw)>72 or extensions.crypt(pw,cfg.pass) is distinct from cfg.pass then
  update putzfee.config set failures=failures+1 where id;
  return 'invalid';
 end if;
 update putzfee.config set failures=0,since=now() where id;
 if items is null then return 'ok'; end if;
 if cfg.version is distinct from ver then return 'changed'; end if;
 if jsonb_typeof(items)<>'array' or jsonb_array_length(items) not between 1 and 80 or length(items::text)>120000 then return 'bad'; end if;
 if exists(select from jsonb_array_elements(items) x where
  not (x ?& array['id','title','note','part']) or jsonb_typeof(x->'title') is distinct from 'string'
  or jsonb_typeof(x->'note') is distinct from 'string' or jsonb_typeof(x->'id') is distinct from 'string'
  or coalesce(x->>'id','') !~ '^t[a-zA-Z0-9-]{1,50}$' or length(trim(x->>'title')) not between 1 and 120
  or length(x->>'note')>2000 or (x->'part') not in ('1'::jsonb,'2'::jsonb,'3'::jsonb))
  or (select count(distinct x->>'id') from jsonb_array_elements(items) x)<>jsonb_array_length(items) then return 'bad'; end if;
 if target is not null then
  update putzfee.calendar c set tasks=items, generation=gen_random_uuid(),
  done=coalesce((select jsonb_object_agg(key,value) from jsonb_each(c.done) where key in (select x->>'id' from jsonb_array_elements(items) x)),'{}')
  where day=target and generation=gen and not removed;
  if not found then return 'changed'; end if;
 end if;
 update putzfee.config set tasks=items,version=version+1 where id;
 return 'ok';
end $$;
revoke all on function public.pf_plan(),public.pf_edit(date,text,boolean,uuid,int),public.pf_settings(text,jsonb,int,date,uuid) from public,authenticated;
grant execute on function public.pf_plan(),public.pf_edit(date,text,boolean,uuid,int),public.pf_settings(text,jsonb,int,date,uuid) to anon;
