-- Additive migration: preserves all messages, projects, accounts and Storage objects.
alter table public.contact_messages
  add column request_id uuid unique,
  add column attachment_path text,
  add column reply_state text not null default 'idle' check (reply_state in ('idle','sending','uncertain','sent')),
  add column reply_attempt uuid,
  add column reply_started_at timestamptz,
  add column reply_text text,
  add column reply_attachment_path text;

grant insert(request_id,attachment_path) on public.contact_messages to anon, authenticated;
alter policy contact_submit on public.contact_messages with check (
  length(trim(name)) between 1 and 200 and length(email) between 3 and 320
  and length(trim(message)) between 1 and 10000 and replied=false and replied_at is null and replied_by is null
  and (attachment_path is null or (request_id is not null and attachment_path like 'contact/'||request_id::text||'/%'))
);

create table public.reply_attempts (
  id uuid primary key,
  message_id uuid references public.contact_messages(id) on delete set null,
  body text not null,
  attachment_path text,
  state text not null check (state in ('sending','uncertain','sent','not_sent')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null,
  resolved_by uuid
);
alter table public.reply_attempts enable row level security;
revoke all on public.reply_attempts from anon, authenticated;
grant select,insert,update on public.reply_attempts to authenticated;
create policy reply_attempts_admin on public.reply_attempts for all to authenticated
using ((select auth.jwt()->'app_metadata'->>'role')='admin')
with check ((select auth.jwt()->'app_metadata'->>'role')='admin');

create function public.begin_reply(p_message_id uuid,p_attempt uuid,p_text text,p_path text default null)
returns boolean language plpgsql security invoker set search_path='' as $$
declare claimed uuid;
begin
  if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'Administrator required' using errcode='42501';
  end if;
  if p_attempt is null or p_text is null or length(trim(p_text)) not between 1 and 10000 then
    raise exception 'Invalid reply';
  end if;
  if p_path is not null and p_path !~ '^replies/[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|xls|xlsx)$' then
    raise exception 'Invalid attachment path';
  end if;
  update public.contact_messages set reply_state='sending',reply_attempt=p_attempt,
    reply_started_at=now(),reply_text=p_text,reply_attachment_path=p_path
  where id=p_message_id and reply_state='idle' and coalesce(replied,false)=false returning id into claimed;
  if claimed is null then return false; end if;
  insert into public.reply_attempts(id,message_id,body,attachment_path,state,created_by)
  values(p_attempt,p_message_id,p_text,p_path,'sending',auth.uid());
  return true;
end $$;

create function public.finish_reply(p_message_id uuid,p_attempt uuid,p_sent boolean)
returns boolean language plpgsql security invoker set search_path='' as $$
declare changed uuid;
begin
  if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'Administrator required' using errcode='42501';
  end if;
  update public.contact_messages set reply_state=case when p_sent then 'sent' else 'uncertain' end,
    replied=case when p_sent then true else replied end,
    replied_at=case when p_sent then now() else replied_at end,
    replied_by=case when p_sent then auth.jwt()->>'email' else replied_by end
  where id=p_message_id and reply_attempt=p_attempt and reply_state in ('sending','uncertain') returning id into changed;
  if changed is null then
    return exists(select 1 from public.contact_messages where id=p_message_id and reply_attempt=p_attempt and reply_state='sent' and p_sent);
  end if;
  update public.reply_attempts set state=case when p_sent then 'sent' else 'uncertain' end,updated_at=now()
    where id=p_attempt;
  return true;
end $$;

create function public.resolve_reply(p_message_id uuid,p_attempt uuid,p_delivered boolean)
returns boolean language plpgsql security invoker set search_path='' as $$
declare changed uuid;
begin
  if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'Administrator required' using errcode='42501';
  end if;
  -- Wait for any in-flight EmailJS request to finish before allowing manual reconciliation.
  update public.contact_messages set reply_state=case when p_delivered then 'sent' else 'idle' end,
    replied=p_delivered,replied_at=case when p_delivered then now() else null end,
    replied_by=case when p_delivered then auth.jwt()->>'email' else null end
  where id=p_message_id and reply_attempt=p_attempt and reply_state in ('sending','uncertain')
    and reply_started_at < now()-interval '2 minutes' returning id into changed;
  if changed is null then return false; end if;
  update public.reply_attempts set state=case when p_delivered then 'sent' else 'not_sent' end,
    updated_at=now(),resolved_by=auth.uid() where id=p_attempt;
  return true;
end $$;

revoke all on function public.begin_reply(uuid,uuid,text,text),public.finish_reply(uuid,uuid,boolean),public.resolve_reply(uuid,uuid,boolean) from public,anon;
grant execute on function public.begin_reply(uuid,uuid,text,text),public.finish_reply(uuid,uuid,boolean),public.resolve_reply(uuid,uuid,boolean) to authenticated;

-- Keep old URLs as historical records; the client extracts their object paths for signing.
update storage.buckets set public=false,file_size_limit=10485760,
  allowed_mime_types=array['application/pdf','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
where id='cotizaciones';
drop policy "Permitir lectura pública jbyg3f_0" on storage.objects;
drop policy "Permitir subida pública jbyg3f_0" on storage.objects;
create policy quotes_admin_read on storage.objects for select to authenticated
using(bucket_id='cotizaciones' and (select auth.jwt()->'app_metadata'->>'role')='admin');
create policy quotes_contact_upload on storage.objects for insert to anon,authenticated
with check(bucket_id='cotizaciones' and name ~ '^contact/[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|xls|xlsx)$');
create policy quotes_reply_upload on storage.objects for insert to authenticated
with check(bucket_id='cotizaciones' and name ~ '^replies/[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|xls|xlsx)$'
  and (select auth.jwt()->'app_metadata'->>'role')='admin');
