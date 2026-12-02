-- Idempotent PostgREST role grants for UNO TODO tables (RLS policies remain enforced)
-- Run this in Supabase SQL Editor if queries return: 42501 permission denied for table ...

grant usage on schema public to anon, authenticated;

grant select on
  public.categories,
  public.products,
  public.customization_templates,
  public.promotional_banners,
  public.discount_codes,
  public.store_settings
to anon;

grant select, insert, update, delete on
  public.profiles,
  public.categories,
  public.products,
  public.customization_templates,
  public.promotional_banners,
  public.discount_codes,
  public.store_settings,
  public.orders
to authenticated;

grant execute on function public.is_admin() to anon, authenticated;
