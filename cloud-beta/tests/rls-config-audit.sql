-- UEFS Academico Cloud: read-only RLS configuration audit.
-- Run in Supabase SQL Editor. This script reads catalog metadata only;
-- it does not create, update, or delete application data.

do $$
declare
  v_profiles_rls boolean;
  v_academic_rls boolean;
begin
  select c.relrowsecurity
    into v_profiles_rls
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = 'profiles';

  select c.relrowsecurity
    into v_academic_rls
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = 'academic_data';

  if coalesce(v_profiles_rls, false) = false then
    raise exception 'FAIL: RLS is not enabled on public.profiles';
  end if;
  if coalesce(v_academic_rls, false) = false then
    raise exception 'FAIL: RLS is not enabled on public.academic_data';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'academic_data'
      and policyname = 'academic_own'
      and cmd = 'ALL'
      and roles @> array['authenticated']
      and qual like '%user_id =%'
      and qual like '%auth.uid%'
      and qual like '%status = ''approved''%'
      and with_check like '%user_id =%'
      and with_check like '%auth.uid%'
      and with_check like '%status = ''approved''%'
  ) then
    raise exception 'FAIL: academic_own does not enforce owner and approved-profile checks for USING and WITH CHECK';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles', 'academic_data')
      and policyname = 'permanent_users_only'
      and permissive = 'RESTRICTIVE'
      and cmd = 'ALL'
      and roles @> array['authenticated']
      and qual like '%auth.jwt%'
      and with_check like '%auth.jwt%'
  ) group by 1
  then
    -- Check each table independently below for a clearer failure.
    null;
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'permanent_users_only'
      and permissive = 'RESTRICTIVE'
      and qual like '%auth.jwt%'
      and with_check like '%auth.jwt%'
  ) then
    raise exception 'FAIL: restrictive permanent-user policy missing on profiles';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'academic_data'
      and policyname = 'permanent_users_only'
      and permissive = 'RESTRICTIVE'
      and qual like '%auth.jwt%'
      and with_check like '%auth.jwt%'
  ) then
    raise exception 'FAIL: restrictive permanent-user policy missing on academic_data';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'profile_admin_update'
      and cmd = 'UPDATE'
      and qual like '%private.is_admin%'
      and with_check like '%private.is_admin%'
  ) then
    raise exception 'FAIL: profile_admin_update policy missing or incomplete';
  end if;

  raise notice 'PASS: RLS configuration checks passed. This validates policy definitions, not live user-session behavior.';
end
$$;
