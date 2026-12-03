-- Privileged test session only. Tests authorization with local role/JWT fixtures;
-- it does not claim to validate JWT signatures. All fixtures are rolled back.
begin;
create temp table security_ids(request_id uuid, message_id uuid, attempt uuid);
insert into security_ids values(gen_random_uuid(),null,gen_random_uuid());
grant select on security_ids to anon,authenticated;
set local role anon;
do $checks$
begin
  insert into public.contact_messages(name,email,message,request_id)
    select $attack$Robert'); DROP TABLE public.projects; --$attack$,
      'security@example.invalid',$attack$<img src=x onerror=alert(1)>$attack$,request_id from security_ids;
  begin
    insert into public.contact_messages(name,email,message,replied) values('Probe','security@example.invalid','test',true);
    raise exception 'Anonymous forged administration state';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.contact_messages(name,email,message,company) values('Probe','security@example.invalid','test',repeat('x',201));
    raise exception 'Oversized public field accepted';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.contact_messages(name,email,message,attachment_url) values('Probe','security@example.invalid','test','https://attacker.invalid/file');
    raise exception 'Untrusted attachment URL accepted';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.contact_messages(name,email,message,request_id,attachment_path,attachment_type)
      select 'Probe','security@example.invalid','test',request_id,'contact/'||request_id::text||'/../outside.pdf','application/pdf' from security_ids;
    raise exception 'Traversal attachment accepted';
  exception when insufficient_privilege then null; end;
end $checks$;
reset role;
update security_ids s set message_id=m.id from public.contact_messages m where s.request_id=m.request_id;
set local role authenticated;
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001","user_metadata":{"role":"admin"},"app_metadata":{}}',true);
do $checks$ declare changed integer; begin
  if exists(select 1 from public.contact_messages) then raise exception 'User metadata elevated read access'; end if;
  if exists(select 1 from public.reply_attempts) then raise exception 'Audit exposed to non-admin'; end if;
  update public.contact_messages set company='tampered' where id=(select message_id from security_ids);
  get diagnostics changed = row_count;
  if changed <> 0 then raise exception 'Non-admin update allowed'; end if;
  delete from public.contact_messages where id=(select message_id from security_ids);
  get diagnostics changed = row_count;
  if changed <> 0 then raise exception 'Non-admin delete allowed'; end if;
  begin
    perform public.begin_reply(message_id,attempt,'unauthorized',null) from security_ids;
    raise exception 'User metadata elevated reply access';
  exception when insufficient_privilege then null; end;
  if exists(select 1 from storage.objects where bucket_id='cotizaciones') then raise exception 'Private object exposed'; end if;
end $checks$;
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000002","app_metadata":{"role":"admin"}}',true);
do $checks$ declare f record; begin
  select * into f from security_ids;
  if not public.begin_reply(f.message_id,f.attempt,$attack$'; SELECT pg_sleep(10); --$attack$,'replies/'||f.message_id::text||'/'||f.attempt::text||'.pdf') then raise exception 'Admin claim failed'; end if;
  if (select reply_text from public.contact_messages where id=f.message_id) <> $attack$'; SELECT pg_sleep(10); --$attack$ then raise exception 'SQL-like content not stored literally'; end if;
end $checks$;
reset role;
do $checks$ begin
  if to_regclass('public.projects') is null then raise exception 'SQL-like input altered schema'; end if;
  if (select count(*) from public.contact_messages where request_id=(select request_id from security_ids) and name=$attack$Robert'); DROP TABLE public.projects; --$attack$) <> 1 then raise exception 'Input not treated as data'; end if;
end $checks$;
select 'PASS: literal SQL-like input, field limits, attachment paths, spoofed roles and non-admin isolation' as result;
rollback;
