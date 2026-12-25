create function putzfee.detail_list(t jsonb) returns text[] language sql immutable set search_path='' as $$
 select array(select distinct (t->>'id')||':'||btrim(line) from unnest(string_to_array(t->>'note',chr(10))) line where btrim(line)<>'')
$$;
create function putzfee.align_ticks(items jsonb, ticks jsonb, expand_done boolean) returns jsonb language plpgsql immutable set search_path='' as $$
declare x jsonb; sub text; parent text; result jsonb:='{}'; ok boolean;
begin
 for x in select value from jsonb_array_elements(items) loop
  parent:=x->>'id';
  if cardinality(putzfee.detail_list(x))=0 then
   ok:=ticks @> jsonb_build_object(parent,true);
  else
   ok:=true;
   foreach sub in array putzfee.detail_list(x) loop
    if (expand_done and ticks @> jsonb_build_object(parent,true)) or ticks @> jsonb_build_object(sub,true) then
     result:=result||jsonb_build_object(sub,true);
    else ok:=false; end if;
   end loop;
  end if;
  if ok then result:=result||jsonb_build_object(parent,true); end if;
 end loop;
 return result;
end $$;
create function putzfee.split_notes(items jsonb) returns jsonb language sql immutable set search_path='' as $$
 select jsonb_agg(case
 when x->>'id'='t0' and x->>'note'=$old$Unten – Sofa, Fernseher, Bar, alle Wandecken und Ofen. Schneekugeln alle 2–3 Wochen.
Oben – Nachttische, alle Wandecken und Jukebox. Ventilatoren von Zeit zu Zeit.$old$ then jsonb_set(x,'{note}',to_jsonb($new$Unten – Sofa
Unten – Fernseher
Unten – Bar
Unten – alle Wandecken
Unten – Ofen
Unten – Schneekugeln (alle 2–3 Wochen)
Oben – Nachttische
Oben – alle Wandecken
Oben – Jukebox
Oben – Ventilatoren (von Zeit zu Zeit)$new$::text))
 when x->>'id'='t1' and x->>'note'=$old$Unten – Spiegel, WC, Brünneli, Wände hinter dem WC und neben dem Brünneli. Dusche nach Bedarf.
Oben – Spiegel, WC, Brünneli, Dusche und Wände hinter WC und Brünneli. Badewanne nach Bedarf. Auf jeden Fall staubsaugen.$old$ then jsonb_set(x,'{note}',to_jsonb($new$Unten – Spiegel
Unten – WC
Unten – Brünneli
Unten – Wand hinter dem WC
Unten – Wand neben dem Brünneli
Unten – Dusche (nach Bedarf)
Oben – Spiegel
Oben – WC
Oben – Brünneli
Oben – Dusche
Oben – Wand hinter dem WC
Oben – Wand hinter dem Brünneli
Oben – Badewanne (nach Bedarf)
Oben – auf jeden Fall staubsaugen$new$::text))
 when x->>'id'='t2' and x->>'note'=$old$Alles wegstellen, Ablagen und Herd putzen. Brünneli mit Zitronenstein reinigen. Fronten und Griffe sowie die Fronten von Backofen und Steamer abwischen.$old$ then jsonb_set(x,'{note}',to_jsonb($new$Alle Sachen wegstellen
Ablagen putzen
Herd putzen
Brünneli mit Zitronenstein reinigen
Fronten abwischen
Griffe abwischen
Backofenfront abwischen
Steamerfront abwischen$new$::text))
 when x->>'id'='t3' and x->>'note'=$old$Alle Räume, Gänge und Bäder unten und oben staubsaugen.$old$ then jsonb_set(x,'{note}',to_jsonb($new$Unten – alle Räume
Unten – Gänge
Unten – Bäder
Oben – alle Räume
Oben – Gänge
Oben – Bäder$new$::text))
 when x->>'id'='t6' and x->>'note'=$old$In Küche und Bad ausräumen und putzen.$old$ then jsonb_set(x,'{note}',to_jsonb($new$Küche – Schubladen ausräumen und putzen
Küche – Kästli ausräumen und putzen
Bad – Schubladen ausräumen und putzen
Bad – Kästli ausräumen und putzen$new$::text))
 else x end order by n) from jsonb_array_elements(items) with ordinality a(x,n)
$$;
update putzfee.config set tasks=putzfee.split_notes(tasks),version=version+1 where id;
update putzfee.calendar set tasks=putzfee.split_notes(tasks),done=putzfee.align_ticks(putzfee.split_notes(tasks),done,true) where not removed;
create or replace function public.pf_edit(d date, k text, checked boolean, gen uuid, ver int) returns jsonb language plpgsql security definer set search_path='' as $$
declare item jsonb; sub text; c putzfee.calendar; cfg putzfee.config;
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
  select x into item from jsonb_array_elements(c.tasks) x where x->>'id'=split_part(k,':',1);
  if not found then raise exception 'task'; end if;
  if k=item->>'id' then
   foreach sub in array putzfee.detail_list(item) loop
    c.done:=jsonb_set(c.done,array[sub],to_jsonb(checked));
   end loop;
  elsif not (k=any(putzfee.detail_list(item))) then raise exception 'detail'; end if;
  c.done:=putzfee.align_ticks(c.tasks,jsonb_set(c.done,array[k],to_jsonb(checked)),false);
 end if;
 update putzfee.calendar set done=c.done,paid=c.paid where day=d;
 return to_jsonb(c)-'removed'-'day';
end $$;

create or replace function public.pf_settings(pw text, items jsonb default null, ver int default null, target date default null, gen uuid default null) returns text language plpgsql security definer set search_path='' as $$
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
  done=putzfee.align_ticks(items,c.done,false)
  where day=target and generation=gen and not removed;
  if not found then return 'changed'; end if;
 end if;
 update putzfee.config set tasks=items,version=version+1 where id;
 return 'ok';
end $$;
