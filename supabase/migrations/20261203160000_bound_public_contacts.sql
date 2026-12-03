-- Bound every public field at the database boundary. Existing rows are untouched.
alter policy contact_submit on public.contact_messages with check (
  length(trim(name)) between 1 and 200
  and length(email) between 3 and 320 and email ~ '^[^[:space:]@]+@[^[:space:]@]+$'
  and length(trim(message)) between 1 and 10000
  and length(coalesce(phone,'')) <= 40
  and length(coalesce(company,'')) <= 200
  and length(coalesce(project_type,'')) <= 100
  and length(coalesce(attachment_name,'')) <= 255
  and length(coalesce(attachment_type,'')) <= 100
  and attachment_url is null
  and replied=false and replied_at is null and replied_by is null
  and (attachment_path is null or (
    request_id is not null
    and attachment_path ~ ('^contact/'||request_id::text||'/[0-9a-f-]{36}\.(pdf|xls|xlsx)$')
    and attachment_type in ('application/pdf','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  ))
);
