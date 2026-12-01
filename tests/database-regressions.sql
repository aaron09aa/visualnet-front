-- Run through a privileged SQL session. Every fixture is rolled back.
begin;
create temp table fixture(request_id uuid, message_id uuid, attempt uuid, second_attempt uuid);
insert into fixture values(gen_random_uuid(),null,gen_random_uuid(),gen_random_uuid());
grant select on fixture to anon,authenticated;
set local role anon;
do $$ begin
  insert into public.contact_messages(name,email,message,request_id) select 'Regression fixture','regression@example.invalid','No email sent',request_id from fixture;
  begin
    insert into public.contact_messages(name,email,message,request_id) select 'Regression fixture','regression@example.invalid','No email sent',request_id from fixture;
    raise exception 'Duplicate contact was accepted';
  exception when unique_violation then null; end;
  begin
    perform * from public.contact_messages;
    raise exception 'Anonymous message read allowed';
  exception when insufficient_privilege then null; end;
  if exists(select 1 from storage.objects where bucket_id='cotizaciones') then raise exception 'Anonymous object listing allowed'; end if;
  begin
    perform public.begin_reply(gen_random_uuid(),gen_random_uuid(),'blocked',null);
    raise exception 'Anonymous reply allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
update fixture f set message_id=m.id from public.contact_messages m where m.request_id=f.request_id;
set local role authenticated;
select set_config('request.jwt.claims','{"role":"authenticated","sub":"6226236c-64ba-43e8-abd3-aa7be90c6fc7","app_metadata":{}}',true);
do $$ begin
  if exists(select 1 from public.contact_messages) then raise exception 'Non-admin message read allowed'; end if;
  if exists(select 1 from public.reply_attempts) then raise exception 'Non-admin delivery audit read allowed'; end if;
  if exists(select 1 from storage.objects where bucket_id='cotizaciones') then raise exception 'Non-admin object read allowed'; end if;
  begin
    perform public.begin_reply(message_id,attempt,'blocked',null) from fixture;
    raise exception 'Non-admin reply allowed';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims','{"role":"authenticated","sub":"90d201a8-e6db-4dcf-ab4b-f33d3597a7a9","email":"alvarado.adm09@gmail.com","app_metadata":{"role":"admin"}}',true);
do $$ declare f record; begin
  select * into f from fixture;
  if not public.begin_reply(f.message_id,f.attempt,'Regression reply',null) then raise exception 'Admin claim failed'; end if;
  if public.begin_reply(f.message_id,f.second_attempt,'Concurrent reply',null) then raise exception 'Second claim allowed'; end if;
  if public.finish_reply(f.message_id,f.second_attempt,true) then raise exception 'Wrong attempt allowed'; end if;
  if not public.finish_reply(f.message_id,f.attempt,false) then raise exception 'Unknown state not recorded'; end if;
  if public.begin_reply(f.message_id,f.second_attempt,'Retry',null) then raise exception 'Unknown delivery retried'; end if;
  if public.resolve_reply(f.message_id,f.attempt,false) then raise exception 'In-flight reconciliation allowed'; end if;
  update public.contact_messages set reply_started_at=now()-interval '3 minutes' where id=f.message_id;
  if not public.resolve_reply(f.message_id,f.attempt,false) then raise exception 'Verified failure not reset'; end if;
  if not public.begin_reply(f.message_id,f.second_attempt,'Verified retry',null) then raise exception 'Verified retry blocked'; end if;
  if not public.finish_reply(f.message_id,f.second_attempt,true) then raise exception 'Success not saved'; end if;
  if not public.finish_reply(f.message_id,f.second_attempt,true) then raise exception 'Completion is not idempotent'; end if;
  if public.begin_reply(f.message_id,gen_random_uuid(),'Duplicate',null) then raise exception 'Sent email resent'; end if;
  if (select count(*) from public.reply_attempts where message_id=f.message_id) <> 2 then raise exception 'Audit missing'; end if;
  if (select state from public.reply_attempts where id=f.attempt) <> 'not_sent' then raise exception 'Reconciliation audit missing'; end if;
  if not exists(select 1 from storage.objects where bucket_id='cotizaciones') then raise exception 'Admin cannot read private objects'; end if;
end $$;
reset role;
select 'PASS: privacy, idempotency, reply claim, uncertainty, reconciliation, audit, admin storage' as result;
rollback;
