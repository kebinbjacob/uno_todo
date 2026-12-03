-- Phase 4: Order Items, Payment Verification Logs, Support Inquiries & RLS
-- Strict Payment Policy: Only cod, manual_upi, bank_transfer, whatsapp supported. NO Razorpay.

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id text not null,
  product_name text not null,
  product_slug text,
  image_url text,
  variant_label text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  line_total numeric(10, 2) not null check (line_total >= 0),
  is_hamper boolean not null default false,
  customization jsonb
);

create index if not exists idx_order_items_order_id on public.order_items (order_id);

alter table public.order_items enable row level security;

create policy "Customers view own order items and admins view all"
  on public.order_items for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.customer_id = auth.uid()
    )
  );

-- Support / Contact Inquiries
create table if not exists public.support_inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  customer_id uuid references public.profiles (id) on delete set null,
  name text not null,
  email text not null,
  phone text,
  subject text not null,
  order_number text,
  message text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved'))
);

alter table public.support_inquiries enable row level security;

create policy "Anyone can submit support inquiries"
  on public.support_inquiries for insert
  with check (true);

create policy "Users view own inquiries and admins view all"
  on public.support_inquiries for select
  using (auth.uid() = customer_id or public.is_admin());

create policy "Admins can update support inquiries"
  on public.support_inquiries for update
  using (public.is_admin())
  with check (public.is_admin());

-- Payment Verification Audit Log (records admin confirmations/rejections)
create table if not exists public.payment_verifications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  order_id uuid not null references public.orders (id) on delete cascade,
  verified_by uuid references public.profiles (id) on delete set null,
  previous_status text not null,
  new_status text not null check (new_status in ('verified_paid', 'failed')),
  notes text
);

alter table public.payment_verifications enable row level security;

create policy "Admins manage payment verification logs"
  on public.payment_verifications for all
  using (public.is_admin())
  with check (public.is_admin());

-- Private payment proof bucket (only admin or owner can view via signed URL)
insert into storage.buckets (id, name, public)
values ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

create policy "Admin read payment proofs"
  on storage.objects for select
  using (bucket_id = 'payment-proofs' and public.is_admin());

grant select, insert on public.order_items to authenticated;
grant insert on public.support_inquiries to anon, authenticated;
grant select, update on public.support_inquiries to authenticated;
grant select, insert on public.payment_verifications to authenticated;
