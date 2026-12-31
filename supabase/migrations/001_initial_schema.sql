-- Smart Receipt Scanner — Initial Supabase Schema & Row Level Security
-- Safe to run in the Supabase SQL Editor or via Supabase CLI migrations.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Helper: updated_at trigger function
-- ---------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1. Profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  default_currency text not null default 'PKR',
  monthly_budget_alert_percent integer not null default 80
    check (monthly_budget_alert_percent between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Auto-create profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 2. Categories (global defaults have user_id IS NULL)
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  icon text not null default 'pricetag-outline',
  color text not null default '#42D6BE',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_categories_unique_name
  on public.categories (
    coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid),
    lower(trim(name))
  );

alter table public.categories enable row level security;

drop policy if exists "Authenticated users can read default and own categories" on public.categories;
create policy "Authenticated users can read default and own categories"
  on public.categories for select
  to authenticated
  using (user_id is null or auth.uid() = user_id);

drop policy if exists "Users can create own categories" on public.categories;
create policy "Users can create own categories"
  on public.categories for insert
  to authenticated
  with check (auth.uid() = user_id and is_default = false);

drop policy if exists "Users can update own categories" on public.categories;
create policy "Users can update own categories"
  on public.categories for update
  to authenticated
  using (auth.uid() = user_id and is_default = false)
  with check (auth.uid() = user_id and is_default = false);

drop policy if exists "Users can delete own categories" on public.categories;
create policy "Users can delete own categories"
  on public.categories for delete
  to authenticated
  using (auth.uid() = user_id and is_default = false);

-- ---------------------------------------------------------------------------
-- 3. Receipts (Expense Records)
-- ---------------------------------------------------------------------------
create table if not exists public.receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  merchant_name text not null check (char_length(trim(merchant_name)) > 0),
  receipt_number text,
  purchase_date date not null,
  currency text not null default 'PKR',
  subtotal numeric(12, 2) check (subtotal is null or subtotal >= 0),
  tax numeric(12, 2) check (tax is null or tax >= 0),
  total_amount numeric(12, 2) not null check (total_amount >= 0),
  image_path text,
  raw_ocr_text text,
  ocr_confidence numeric(5, 2) check (ocr_confidence is null or (ocr_confidence >= 0 and ocr_confidence <= 100)),
  ocr_engine text,
  notes text,
  client_request_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_receipts_user_date
  on public.receipts (user_id, purchase_date desc, created_at desc);

create index if not exists idx_receipts_user_category
  on public.receipts (user_id, category_id);

create unique index if not exists idx_receipts_idempotency
  on public.receipts (user_id, client_request_id)
  where client_request_id is not null;

drop trigger if exists set_receipts_updated_at on public.receipts;
create trigger set_receipts_updated_at
  before update on public.receipts
  for each row execute function public.handle_updated_at();

alter table public.receipts enable row level security;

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

-- ---------------------------------------------------------------------------
-- 4. Receipt Line Items
-- ---------------------------------------------------------------------------
create table if not exists public.receipt_items (
  id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null references public.receipts(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  quantity numeric(10, 3) not null default 1 check (quantity > 0),
  unit_price numeric(12, 2) not null default 0 check (unit_price >= 0),
  total_price numeric(12, 2) not null default 0 check (total_price >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_receipt_items_receipt
  on public.receipt_items (receipt_id, sort_order asc);

alter table public.receipt_items enable row level security;

drop policy if exists "Users can view own receipt items" on public.receipt_items;
create policy "Users can view own receipt items"
  on public.receipt_items for select
  to authenticated
  using (
    exists (
      select 1 from public.receipts r
      where r.id = receipt_items.receipt_id
        and r.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert own receipt items" on public.receipt_items;
create policy "Users can insert own receipt items"
  on public.receipt_items for insert
  to authenticated
  with check (
    exists (
      select 1 from public.receipts r
      where r.id = receipt_items.receipt_id
        and r.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own receipt items" on public.receipt_items;
create policy "Users can update own receipt items"
  on public.receipt_items for update
  to authenticated
  using (
    exists (
      select 1 from public.receipts r
      where r.id = receipt_items.receipt_id
        and r.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.receipts r
      where r.id = receipt_items.receipt_id
        and r.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own receipt items" on public.receipt_items;
create policy "Users can delete own receipt items"
  on public.receipt_items for delete
  to authenticated
  using (
    exists (
      select 1 from public.receipts r
      where r.id = receipt_items.receipt_id
        and r.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- 5. Budgets (category_id IS NULL => overall monthly budget)
-- ---------------------------------------------------------------------------
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null default 'PKR',
  alert_threshold_percent integer not null default 80
    check (alert_threshold_percent between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_budgets_user_month_category
  on public.budgets (
    user_id,
    month,
    coalesce(category_id, '00000000-0000-0000-0000-000000000000'::uuid)
  );

drop trigger if exists set_budgets_updated_at on public.budgets;
create trigger set_budgets_updated_at
  before update on public.budgets
  for each row execute function public.handle_updated_at();

alter table public.budgets enable row level security;

drop policy if exists "Users can view own budgets" on public.budgets;
create policy "Users can view own budgets"
  on public.budgets for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own budgets" on public.budgets;
create policy "Users can insert own budgets"
  on public.budgets for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own budgets" on public.budgets;
create policy "Users can update own budgets"
  on public.budgets for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own budgets" on public.budgets;
create policy "Users can delete own budgets"
  on public.budgets for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 6. Private Storage Bucket for Receipt Images
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'receipts',
  'receipts',
  false,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

drop policy if exists "Users can read own receipt images" on storage.objects;
create policy "Users can read own receipt images"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can upload own receipt images" on storage.objects;
create policy "Users can upload own receipt images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own receipt images" on storage.objects;
create policy "Users can update own receipt images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own receipt images" on storage.objects;
create policy "Users can delete own receipt images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
