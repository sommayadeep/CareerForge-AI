create table if not exists public.career_workspaces (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint career_workspaces_data_is_object check (jsonb_typeof(data) = 'object')
);

alter table public.career_workspaces enable row level security;

revoke all on public.career_workspaces from anon, authenticated;
grant select, insert, update, delete on public.career_workspaces to authenticated;

drop policy if exists "Users can view their own workspace" on public.career_workspaces;
create policy "Users can view their own workspace"
  on public.career_workspaces for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own workspace" on public.career_workspaces;
create policy "Users can create their own workspace"
  on public.career_workspaces for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own workspace" on public.career_workspaces;
create policy "Users can update their own workspace"
  on public.career_workspaces for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own workspace" on public.career_workspaces;
create policy "Users can delete their own workspace"
  on public.career_workspaces for delete
  to authenticated
  using ((select auth.uid()) = user_id);
