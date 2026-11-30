-- Solo lectura. Ejecutar en el SQL Editor del proyecto correcto antes de preparar una migración.
-- No contiene claves ni modifica datos, permisos o buckets.
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where (schemaname = 'public' and tablename in ('projects', 'contact_messages'))
   or (schemaname = 'storage' and tablename = 'objects')
order by schemaname, tablename, policyname;

select n.nspname as schema_name, c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('projects', 'contact_messages');

select table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name in ('projects', 'contact_messages')
order by table_name, ordinal_position;

select id, public, file_size_limit, allowed_mime_types
from storage.buckets where id = 'cotizaciones';

select count(*) as admin_accounts
from auth.users where raw_app_meta_data ->> 'role' = 'admin';
