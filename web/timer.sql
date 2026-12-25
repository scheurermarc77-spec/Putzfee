alter table putzfee.calendar add column timer jsonb not null default '{"used":0,"events":[]}'::jsonb;

create function putzfee.clear_reopened_timer() returns trigger
language plpgsql set search_path='' as $$
begin
 if old.removed and not new.removed then
  new.timer:='{"used":0,"events":[]}'::jsonb;
 end if;
 return new;
end $$;
create trigger reset_timer before update of removed on putzfee.calendar
 for each row execute function putzfee.clear_reopened_timer();

create or replace function public.pf_plan() returns jsonb language sql security definer stable set search_path='' as $$
select jsonb_build_object('nowMs',floor(extract(epoch from statement_timestamp())*1000)::bigint,'tasks',tasks,'version',version,'days',coalesce((select jsonb_object_agg(to_char(day,'YYYY-MM-DD'),to_jsonb(c)-'removed'-'day') from putzfee.calendar c where not removed),'{}')) from putzfee.config
$$;

create function public.pf_clock(d date, action text, gen uuid, ver integer, expected integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 r jsonb; t jsonb; prev text; stamp bigint; elapsed bigint; since_ms bigint;
begin
 if action is null or action not in ('start','pause','resume','stop') or expected is null or expected<0 then
   raise exception 'invalid event';
 end if;
 -- Save the day and acquire its row lock before checking for duplicate events.
 r:=public.pf_edit(d,'save',false,gen,ver);
 t:=r->'timer';
 prev:=coalesce(t->'events'->-1->>'kind','stop');
 if jsonb_array_length(t->'events')<>expected or
    (action='start' and prev<>'stop') or
    (action='resume' and prev<>'pause') or
    (action='pause' and prev not in ('start','resume')) or
    (action='stop' and prev='stop') then
   raise exception 'refresh';
 end if;
 stamp:=floor(extract(epoch from clock_timestamp())*1000)::bigint;
 elapsed:=(t->>'used')::bigint;
 since_ms:=(t->'events'->-1->>'at')::bigint;
 if prev in ('start','resume') then
  elapsed:=elapsed+greatest(0,stamp-since_ms);
 end if;
 t:=jsonb_build_object('used',elapsed,'events',(t->'events')||jsonb_build_array(jsonb_build_object('kind',action,'at',stamp)));
 update putzfee.calendar set timer=t where day=d;
 return jsonb_build_object('row',jsonb_set(r,'{timer}',t),'nowMs',stamp);
end $$;
revoke all on function public.pf_clock(date,text,uuid,integer,integer) from public,authenticated;
grant execute on function public.pf_clock(date,text,uuid,integer,integer) to anon;
