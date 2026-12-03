-- UNO TODO Phase 3: Build Your Own Hamper Schema, Triggers, RLS Policies, Grants & Seeds
-- Note: public.products.is_hamper_eligible already exists from 20261202000001_initial_schema.sql.

-- 1. Reusable updated_at trigger function
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Supporting index on existing products table for hamper-eligible queries
create index if not exists idx_products_active_hamper_eligible
  on public.products (is_active, is_hamper_eligible);

-- 3. Hamper Boxes
create table if not exists public.hamper_boxes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  image_url text,
  price numeric(10, 2) not null check (price >= 0),
  max_items integer not null default 4 check (max_items >= 1),
  dimensions text,
  badge text,
  stock_quantity integer not null default 10 check (stock_quantity >= 0),
  display_order integer not null default 0,
  is_active boolean not null default true
);

create index if not exists idx_hamper_boxes_active_order
  on public.hamper_boxes (is_active, display_order);

drop trigger if exists set_hamper_boxes_updated_at on public.hamper_boxes;
create trigger set_hamper_boxes_updated_at
  before update on public.hamper_boxes
  for each row execute procedure public.handle_updated_at();

alter table public.hamper_boxes enable row level security;

create policy "Public can view active hamper boxes or admins view all"
  on public.hamper_boxes for select
  using (is_active = true or public.is_admin());

create policy "Admins can insert hamper boxes"
  on public.hamper_boxes for insert
  with check (public.is_admin());

create policy "Admins can update hamper boxes"
  on public.hamper_boxes for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete hamper boxes"
  on public.hamper_boxes for delete
  using (public.is_admin());

-- 4. Hamper Addons (Ribbons, Greeting Cards, Wraps, Decor)
create table if not exists public.hamper_addons (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null,
  description text not null default '',
  image_url text,
  price numeric(10, 2) not null default 0 check (price >= 0),
  addon_type text not null default 'ribbon' check (addon_type in ('ribbon', 'card', 'wrap', 'filler_decor')),
  display_order integer not null default 0,
  is_active boolean not null default true
);

create index if not exists idx_hamper_addons_active_order
  on public.hamper_addons (is_active, display_order);

drop trigger if exists set_hamper_addons_updated_at on public.hamper_addons;
create trigger set_hamper_addons_updated_at
  before update on public.hamper_addons
  for each row execute procedure public.handle_updated_at();

alter table public.hamper_addons enable row level security;

create policy "Public can view active hamper addons or admins view all"
  on public.hamper_addons for select
  using (is_active = true or public.is_admin());

create policy "Admins can insert hamper addons"
  on public.hamper_addons for insert
  with check (public.is_admin());

create policy "Admins can update hamper addons"
  on public.hamper_addons for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete hamper addons"
  on public.hamper_addons for delete
  using (public.is_admin());

-- 5. Customer Saved Hampers (Authenticated owners & admins only)
create table if not exists public.saved_hampers (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  customer_id uuid not null references public.profiles (id) on delete cascade,
  name text not null default 'My Custom Hamper',
  box_id uuid not null references public.hamper_boxes (id) on delete restrict,
  filler_items jsonb not null default '[]'::jsonb,
  addon_ids uuid[] not null default '{}',
  greeting_note text,
  estimated_total numeric(10, 2) not null default 0 check (estimated_total >= 0)
);

create index if not exists idx_saved_hampers_customer_id
  on public.saved_hampers (customer_id);

drop trigger if exists set_saved_hampers_updated_at on public.saved_hampers;
create trigger set_saved_hampers_updated_at
  before update on public.saved_hampers
  for each row execute procedure public.handle_updated_at();

alter table public.saved_hampers enable row level security;

create policy "Customers can view own saved hampers or admins view all"
  on public.saved_hampers for select
  using (auth.uid() = customer_id or public.is_admin());

create policy "Customers can insert own saved hampers"
  on public.saved_hampers for insert
  with check (auth.uid() = customer_id);

create policy "Customers can update own saved hampers or admins update all"
  on public.saved_hampers for update
  using (auth.uid() = customer_id or public.is_admin())
  with check (auth.uid() = customer_id or public.is_admin());

create policy "Customers can delete own saved hampers or admins delete all"
  on public.saved_hampers for delete
  using (auth.uid() = customer_id or public.is_admin());

-- 6. PostgREST Role Grants (anon gets public catalog tables only; saved_hampers is private)
grant select on public.hamper_boxes, public.hamper_addons to anon;
grant select, insert, update, delete on public.hamper_boxes, public.hamper_addons, public.saved_hampers to authenticated;

-- 7. Idempotent UNO TODO Hamper Seeds
insert into public.hamper_boxes (
  name,
  slug,
  description,
  image_url,
  price,
  max_items,
  dimensions,
  badge,
  stock_quantity,
  display_order,
  is_active
)
values
  (
    'Signature Flamingo Pink Box',
    'signature-flamingo-pink-box',
    'Sturdy matte flamingo pink rigid gift box with embossed silver foil UNO TODO monogram.',
    'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?q=80&w=800&auto=format&fit=crop',
    399,
    4,
    '28 × 22 × 11 cm',
    'Bestseller',
    25,
    1,
    true
  ),
  (
    'Blush Velvet Luxury Trunk',
    'blush-velvet-luxury-trunk',
    'Plush blush velvet keepsake trunk with magnetic closure and brushed rose-gold clasps.',
    'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=800&auto=format&fit=crop',
    699,
    6,
    '34 × 26 × 14 cm',
    'Luxury Edition',
    15,
    2,
    true
  ),
  (
    'Artisan Pine Wood Keepsake Chest',
    'artisan-pine-wood-chest',
    'Hand-finished natural pine chest with antique brass latch, wax seal, and satin lining.',
    'https://images.unsplash.com/photo-1534349762230-e0cadf78f5da?q=80&w=800&auto=format&fit=crop',
    899,
    8,
    '38 × 28 × 16 cm',
    'Grand Keepsake',
    10,
    3,
    true
  ),
  (
    'Petite Soft Pink Keepsake Box',
    'petite-soft-pink-box',
    'Compact soft pink boutique box crafted for intimate two-item fragrance or candle pairings.',
    'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?q=80&w=600&auto=format&fit=crop',
    249,
    2,
    '20 × 16 × 9 cm',
    'Starter',
    30,
    4,
    true
  )
on conflict (slug) do nothing;

insert into public.hamper_addons (name, description, price, addon_type, display_order, is_active)
select 'Flamingo Satin Ribbon & Wax Seal', 'Hand-tied double-faced satin ribbon finished with a deep rose UNO TODO wax seal.', 49, 'ribbon', 1, true
where not exists (
  select 1 from public.hamper_addons where name = 'Flamingo Satin Ribbon & Wax Seal'
);

insert into public.hamper_addons (name, description, price, addon_type, display_order, is_active)
select 'Deep Rose Foil-Stamped Greeting Card', 'Heavy 350 GSM cotton card with your personalized message calligraphed inside.', 79, 'card', 2, true
where not exists (
  select 1 from public.hamper_addons where name = 'Deep Rose Foil-Stamped Greeting Card'
);

insert into public.hamper_addons (name, description, price, addon_type, display_order, is_active)
select 'Botanical Dried Baby''s Breath Sprig', 'Delicate preserved floral accent tucked inside the gift bed for romantic unboxing.', 99, 'filler_decor', 3, true
where not exists (
  select 1 from public.hamper_addons where name = 'Botanical Dried Baby''s Breath Sprig'
);

insert into public.hamper_addons (name, description, price, addon_type, display_order, is_active)
select 'Soft Pink Silk Tissue & Shredded Crinkle Wrap', 'Complimentary protective blush tissue lining and signature crinkle fill.', 0, 'wrap', 4, true
where not exists (
  select 1 from public.hamper_addons where name = 'Soft Pink Silk Tissue & Shredded Crinkle Wrap'
);
