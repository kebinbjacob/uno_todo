-- UNO TODO Initial PostgreSQL Schema & Row-Level Security Policies
-- Strict Payment Policy: Only cod, manual_upi, bank_transfer, whatsapp supported. NO Razorpay.

create extension if not exists "pgcrypto";

-- 1. Profiles & Role Helper
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  email text not null,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'admin'))
);

alter table public.profiles enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create policy "Users can view own profile or admins view all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update own non-role profile fields"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (
    public.is_admin()
    or (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()))
  );

-- 2. Dynamic Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null,
  slug text not null unique,
  description text,
  icon_name text default 'Gift',
  image_url text,
  display_order integer not null default 0,
  is_featured boolean not null default false,
  is_active boolean not null default true
);

alter table public.categories enable row level security;

create policy "Public can view active categories or admins view all"
  on public.categories for select
  using (is_active = true or public.is_admin());

create policy "Admins can insert categories"
  on public.categories for insert
  with check (public.is_admin());

create policy "Admins can update categories"
  on public.categories for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete categories"
  on public.categories for delete
  using (public.is_admin());

-- 3. Customization Field Templates (Reusable Admin Configurations)
create table if not exists public.customization_templates (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  field_key text not null unique,
  field_label text not null,
  field_type text not null check (field_type in ('text', 'textarea', 'select', 'color', 'image_upload', 'checkbox')),
  placeholder text,
  helper_text text,
  options jsonb default '[]'::jsonb,
  max_length integer,
  price_delta numeric(10, 2) not null default 0 check (price_delta >= 0),
  is_required boolean not null default false,
  is_active boolean not null default true
);

alter table public.customization_templates enable row level security;

create policy "Public can view active customization templates or admins view all"
  on public.customization_templates for select
  using (is_active = true or public.is_admin());

create policy "Admins can manage customization templates"
  on public.customization_templates for all
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Products & Variants
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null,
  slug text not null unique,
  description text not null,
  base_price numeric(10, 2) not null check (base_price >= 0),
  compare_at_price numeric(10, 2) check (compare_at_price is null or compare_at_price >= 0),
  sku text unique,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  images text[] not null default '{}',
  variants jsonb not null default '[]'::jsonb,
  badge text,
  features text[] not null default '{}',
  is_active boolean not null default true,
  is_featured boolean not null default false,
  is_customizable boolean not null default false,
  customization_fields jsonb not null default '[]'::jsonb,
  is_hamper_eligible boolean not null default true
);

create index if not exists idx_products_category_id on public.products (category_id);
create index if not exists idx_products_active_featured on public.products (is_active, is_featured);

alter table public.products enable row level security;

create policy "Public can view active products or admins view all"
  on public.products for select
  using (is_active = true or public.is_admin());

create policy "Admins can insert products"
  on public.products for insert
  with check (public.is_admin());

create policy "Admins can update products"
  on public.products for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete products"
  on public.products for delete
  using (public.is_admin());

-- 5. Promotional Banners
create table if not exists public.promotional_banners (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title text not null,
  subtitle text,
  cta_label text default 'Explore Now',
  cta_link text default '/shop',
  badge_text text,
  theme text not null default 'flamingo' check (theme in ('flamingo', 'rose', 'soft')),
  display_order integer not null default 0,
  is_active boolean not null default true
);

alter table public.promotional_banners enable row level security;

create policy "Public can view active banners or admins view all"
  on public.promotional_banners for select
  using (is_active = true or public.is_admin());

create policy "Admins can manage banners"
  on public.promotional_banners for all
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Discount Codes
create table if not exists public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  code text not null unique,
  description text,
  discount_type text not null check (discount_type in ('percentage', 'fixed')),
  discount_value numeric(10, 2) not null check (discount_value > 0),
  min_order_amount numeric(10, 2) not null default 0 check (min_order_amount >= 0),
  max_discount_amount numeric(10, 2),
  is_active boolean not null default true,
  expires_at timestamptz
);

alter table public.discount_codes enable row level security;

create policy "Public can validate active discount codes or admins view all"
  on public.discount_codes for select
  using (is_active = true or public.is_admin());

create policy "Admins can manage discount codes"
  on public.discount_codes for all
  using (public.is_admin())
  with check (public.is_admin());

-- 7. Store Settings & Manual Payment Configurations
create table if not exists public.store_settings (
  id uuid primary key default gen_random_uuid(),
  updated_at timestamptz not null default now(),
  store_name text not null default 'UNO TODO',
  tagline text not null default 'Everything You Love, All in One Place!',
  support_email text not null default 'unotodoonline@gmail.com',
  whatsapp_number text not null default '',
  free_shipping_threshold numeric(10, 2) not null default 999,
  standard_delivery_charge numeric(10, 2) not null default 99,
  payment_methods jsonb not null default '{
    "manual_upi": {"enabled": true, "upi_id": "", "display_name": "UNO TODO Boutique", "instructions": "Scan QR or pay via UPI app and enter your 12-digit UTR reference."},
    "bank_transfer": {"enabled": true, "bank_name": "", "account_name": "UNO TODO", "account_number": "", "ifsc_code": "", "instructions": "Transfer via IMPS/NEFT and enter your transaction reference."},
    "cod": {"enabled": true, "instructions": "Pay in cash upon delivery."},
    "whatsapp": {"enabled": true, "instructions": "Place order with our boutique stylist via WhatsApp."}
  }'::jsonb
);

alter table public.store_settings enable row level security;

create policy "Public can read store settings"
  on public.store_settings for select
  using (true);

create policy "Admins can update store settings"
  on public.store_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- 8. Orders (Manual Verification Lifecycle - Phase 4 Integration Ready)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  order_number text not null unique,
  customer_id uuid references public.profiles (id) on delete set null,
  customer_email text not null,
  customer_phone text not null,
  customer_name text not null,
  shipping_address jsonb not null,
  subtotal numeric(10, 2) not null check (subtotal >= 0),
  discount_amount numeric(10, 2) not null default 0 check (discount_amount >= 0),
  customization_charges numeric(10, 2) not null default 0 check (customization_charges >= 0),
  delivery_charge numeric(10, 2) not null default 0 check (delivery_charge >= 0),
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  discount_code text,
  payment_method text not null check (payment_method in ('cod', 'manual_upi', 'bank_transfer', 'whatsapp')),
  payment_status text not null default 'pending_verification' check (payment_status in ('pending_verification', 'verified_paid', 'failed', 'cod_pending')),
  payment_reference text,
  payment_proof_path text,
  order_status text not null default 'placed' check (order_status in ('placed', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  admin_notes text
);

alter table public.orders enable row level security;

create policy "Customers view own orders and admins view all"
  on public.orders for select
  using (auth.uid() = customer_id or public.is_admin());

create policy "Admins can update orders and confirm payments"
  on public.orders for update
  using (public.is_admin())
  with check (public.is_admin());

-- 9. Storage Buckets (Public Product Assets vs Private Customer Customizations)
insert into storage.buckets (id, name, public)
values ('product-assets', 'product-assets', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('customer-customizations', 'customer-customizations', false)
on conflict (id) do nothing;

create policy "Public read access for product assets"
  on storage.objects for select
  using (bucket_id = 'product-assets');

create policy "Admin write access for product assets"
  on storage.objects for all
  using (bucket_id = 'product-assets' and public.is_admin())
  with check (bucket_id = 'product-assets' and public.is_admin());

create policy "Authorized owner or admin read for customer customizations"
  on storage.objects for select
  using (
    bucket_id = 'customer-customizations'
    and (public.is_admin() or auth.uid() = owner)
  );

create policy "Authenticated users can upload private customizations"
  on storage.objects for insert
  with check (
    bucket_id = 'customer-customizations'
    and auth.uid() is not null
  );

-- 10. PostgREST Role Grants (enforced by Row-Level Security policies above)
grant usage on schema public to anon, authenticated;

grant select on public.categories, public.products, public.customization_templates,
  public.promotional_banners, public.discount_codes, public.store_settings to anon;

grant select, insert, update, delete on public.profiles, public.categories, public.products,
  public.customization_templates, public.promotional_banners, public.discount_codes,
  public.store_settings, public.orders to authenticated;

grant execute on function public.is_admin() to anon, authenticated;

