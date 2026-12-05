-- Checkout and catalog permission repairs.
-- Safe to run multiple times.

grant usage on schema public to anon, authenticated, service_role;

-- Public catalog reads used by checkout pricing validation and product pages.
grant select on
  public.categories,
  public.products,
  public.customization_templates,
  public.hamper_boxes,
  public.hamper_addons,
  public.discount_codes,
  public.store_settings
to anon;

grant select on
  public.categories,
  public.products,
  public.customization_templates,
  public.hamper_boxes,
  public.hamper_addons,
  public.discount_codes,
  public.store_settings
to authenticated;

-- Edge Functions use the service_role key for server-side validation and order creation.
grant select, insert, update on
  public.products,
  public.hamper_boxes,
  public.hamper_addons,
  public.discount_codes,
  public.store_settings,
  public.orders,
  public.order_items
to service_role;

grant select, insert on public.order_items to authenticated;

drop policy if exists "Public can view active products or admins view all" on public.products;
create policy "Public can view active products or admins view all"
  on public.products for select
  using (is_active = true or public.is_admin());

drop policy if exists "Public can view active hamper boxes or admins view all" on public.hamper_boxes;
create policy "Public can view active hamper boxes or admins view all"
  on public.hamper_boxes for select
  using (is_active = true or public.is_admin());

drop policy if exists "Public can view active hamper addons or admins view all" on public.hamper_addons;
create policy "Public can view active hamper addons or admins view all"
  on public.hamper_addons for select
  using (is_active = true or public.is_admin());
