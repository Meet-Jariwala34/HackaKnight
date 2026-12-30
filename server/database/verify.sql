-- Read-only verification, after bootstrap.sql
select table_name, count(*) as columns
from information_schema.columns
where table_schema = 'public' and table_name in
  ('user_table','job_table','candidates','resume_analyses','interview_sessions')
group by table_name order by table_name;

select relname as table_name, relrowsecurity as rls_enabled
from pg_class join pg_namespace on pg_namespace.oid = pg_class.relnamespace
where nspname = 'public' and relname in
  ('user_table','job_table','candidates','resume_analyses','interview_sessions')
order by relname;

select job_id, rols, company_name, is_demo from public.job_table order by job_id;
