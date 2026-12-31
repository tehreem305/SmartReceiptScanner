-- Smart Receipt Scanner — Fix Table Grants, Sequences, Profile Backfill & RLS Verification
-- Safe, idempotent migration. Run in Supabase Dashboard -> SQL Editor.

-- 1. Schema & table privileges for authenticated users (PostgreSQL checks GRANTs before RLS)
grant usage on schema public to authenticated;

revoke all on public.profiles, public.categories, public.receipts, public.receipt_items, public.budgets from anon;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.receipts to authenticated;
grant select, insert, update, delete on public.receipt_items to authenticated;
grant select, insert, update, delete on public.budgets to authenticated;

grant usage, select on all sequences in schema public to authenticated;

-- 2. Ensure RLS remains enabled on all application tables
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.receipts enable row level security;
alter table public.receipt_items enable row level security;
alter table public.budgets enable row level security;

-- 3. Backfill profiles for any auth.users created before trigger or during signup
insert into public.profiles (id, full_name)
select
  u.id,
  coalesce(u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1))
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
)
on conflict (id) do nothing;

-- 4. Re-assert receipts RLS policies (authenticated, scoped to auth.uid())
drop policy if exists "Users can view own receipts" on public.receipts;
create policy "Users can view own receipts"
  on public.receipts for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own receipts" on public.receipts;
create policy "Users can insert own receipts"
  on public.receipts for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own receipts" on public.receipts;
create policy "Users can update own receipts"
  on public.receipts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own receipts" on public.receipts;
create policy "Users can delete own receipts"
  on public.receipts for delete
  to authenticated
  using (auth.uid() = user_id);
