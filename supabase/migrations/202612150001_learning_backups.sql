-- Initial cloud persistence. Apply once using Supabase migrations.
begin;
create table public.learning_backups (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  constraint learning_backup_shape check ((
    jsonb_typeof(payload) = 'object'
    and payload @> '{"schemaVersion":1}'::jsonb
    and jsonb_typeof(payload->'profile') = 'object'
    and jsonb_typeof(payload->'attempts') = 'array'
    and octet_length(payload::text) <= 2000000
    and case when jsonb_typeof(payload->'attempts') = 'array'
      then jsonb_array_length(payload->'attempts') <= 1500 else false end
  ) is true)
);
alter table public.learning_backups enable row level security;
revoke all on public.learning_backups from public, anon, authenticated;
grant select on public.learning_backups to authenticated;
create policy "Students read own backup" on public.learning_backups
  for select to authenticated using ((select auth.uid()) = user_id);

-- Writes derive ownership from auth.uid(); expected user only guards session changes.
-- Compare-and-swap: a stale device cannot overwrite a more recent revision.
create function public.save_learning_backup(p_payload jsonb, p_expected_revision uuid, p_expected_user uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_revision uuid;
begin
  if v_uid is null or v_uid is distinct from p_expected_user then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_expected_revision is null then
    insert into public.learning_backups(user_id, payload)
    values (v_uid, p_payload)
    on conflict (user_id) do nothing
    returning revision into v_revision;
  else
    update public.learning_backups set payload = p_payload, revision = gen_random_uuid(), updated_at = now()
    where user_id = v_uid and revision = p_expected_revision
    returning revision into v_revision;
  end if;
  if v_revision is null then raise exception 'Backup changed; reload before replacing' using errcode = '40001'; end if;
  return v_revision;
end;
$$;
revoke all on function public.save_learning_backup(jsonb, uuid, uuid) from public, anon, authenticated;
grant execute on function public.save_learning_backup(jsonb, uuid, uuid) to authenticated;

create function public.delete_learning_backup(p_expected_revision uuid, p_expected_user uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or auth.uid() is distinct from p_expected_user then raise exception 'Authentication required' using errcode = '42501'; end if;
  delete from public.learning_backups where user_id = auth.uid() and revision = p_expected_revision;
  if not found then raise exception 'Backup changed; reload before deleting' using errcode = '40001'; end if;
end;
$$;
revoke all on function public.delete_learning_backup(uuid, uuid) from public, anon, authenticated;
grant execute on function public.delete_learning_backup(uuid, uuid) to authenticated;
commit;
