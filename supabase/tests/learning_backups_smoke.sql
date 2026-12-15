-- STAGING ONLY. Run as the postgres project owner after applying the migration.
-- All fixture writes roll back. Do not run against a production project.
begin;
insert into auth.users(id,email) values
 ('00000000-0000-4000-8000-0000000000a1','lb-sql-a@example.invalid'),
 ('00000000-0000-4000-8000-0000000000b2','lb-sql-b@example.invalid');
do $$
begin
  if has_table_privilege('anon','public.learning_backups','SELECT') or
     has_function_privilege('anon','public.save_learning_backup(jsonb,uuid,uuid)','EXECUTE') or
     has_function_privilege('anon','public.delete_learning_backup(uuid,uuid)','EXECUTE') or
     has_table_privilege('authenticated','public.learning_backups','INSERT') or
     has_table_privilege('authenticated','public.learning_backups','UPDATE') or
     has_table_privilege('authenticated','public.learning_backups','DELETE')
  then raise exception 'Unexpected direct grants'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000a1',true);
do $$
declare
  p jsonb := '{"schemaVersion":1,"profile":{"name":"Test","language":"en"},"attempts":[]}'::jsonb;
  a uuid := '00000000-0000-4000-8000-0000000000a1';
  b uuid := '00000000-0000-4000-8000-0000000000b2';
  r uuid;
  r2 uuid;
begin
  r := public.save_learning_backup(p,null,a);
  if r is null or (select count(*) from public.learning_backups) <> 1 then raise exception 'Owner cannot read'; end if;
  begin perform public.save_learning_backup(p,null,a); raise exception 'Missing stale insert guard'; exception when serialization_failure then null; end;
  r2 := public.save_learning_backup(p,r,a);
  if r2 = r then raise exception 'Revision did not change'; end if;
  begin perform public.save_learning_backup(p,r,a); raise exception 'Missing stale update guard'; exception when serialization_failure then null; end;
  begin perform public.delete_learning_backup(r,a); raise exception 'Missing stale delete guard'; exception when serialization_failure then null; end;
  begin perform public.save_learning_backup('{"schemaVersion":1}'::jsonb,r2,a); raise exception 'Invalid shape allowed'; exception when check_violation then null; end;
  perform set_config('request.jwt.claim.sub',b::text,true);
  if (select count(*) from public.learning_backups) <> 0 then raise exception 'Cross-account read allowed'; end if;
  begin perform public.save_learning_backup(p,r2,a); raise exception 'Cross-account write allowed'; exception when insufficient_privilege then null; end;
  begin perform public.delete_learning_backup(r2,a); raise exception 'Cross-account delete allowed'; exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',a::text,true);
  perform public.delete_learning_backup(r2,a);
  if (select count(*) from public.learning_backups) <> 0 then raise exception 'Delete failed'; end if;
end $$;
rollback;
