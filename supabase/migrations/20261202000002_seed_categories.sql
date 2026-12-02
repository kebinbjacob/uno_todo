-- Seed the 15 official UNO TODO Business Categories & Default Store Settings

insert into public.categories (name, slug, description, icon_name, display_order, is_featured, is_active)
values
  ('Men''s Clothing', 'mens-clothing', 'Elevated, contemporary apparel tailored with premium fabrics.', 'Shirt', 1, true, true),
  ('Women''s Clothing', 'womens-clothing', 'Timeless silhouettes and chic everyday luxury for women.', 'Sparkles', 2, true, true),
  ('Kids'' Clothing', 'kids-clothing', 'Playful, soft, and comfortable clothing for little ones.', 'Smile', 3, false, true),
  ('Customized Printed T-shirts & Shirts', 'custom-printed-tees', 'High-definition customized graphic tees, shirts, and custom quotes.', 'Printer', 4, true, true),
  ('Embroidery Collections & Dresses', 'embroidery-collections', 'Intricately hand-embroidered motifs and artisanal boutique dresses.', 'Scissors', 5, true, true),
  ('Mini Portraits', 'mini-portraits', 'Charming pocket-sized artwork and hand-painted mini canvases.', 'Image', 6, false, true),
  ('Customized Portraits', 'customized-portraits', 'Custom bespoke watercolor, charcoal, and acrylic portraits from your memories.', 'Palette', 7, true, true),
  ('Mural Artwork', 'mural-artwork', 'Statement wall art pieces and hand-crafted artistic centerpieces.', 'Brush', 8, false, true),
  ('Personalized Photo Frames', 'personalized-frames', 'Engraved, archival-quality wooden and acrylic photo keepsakes.', 'Frame', 9, true, true),
  ('Gifts & Hampers', 'gifts-and-hampers', 'Curated gift boxes wrapped with flamingo satin ribbons.', 'Gift', 10, true, true),
  ('Pipeline Crafts', 'pipeline-crafts', 'Industrial rustic piping accents, lighting, and geometric craft decor.', 'Wrench', 11, false, true),
  ('Perfumes', 'perfumes', 'Artisanal boutique eau de parfums with intoxicating lingering notes.', 'Droplet', 12, true, true),
  ('Attars', 'attars', 'Traditional pure concentrated botanical perfume oils and ouds.', 'FlaskConical', 13, false, true),
  ('Candles', 'candles', 'Hand-poured pure soy wax scented candles with delicate floral notes.', 'Flame', 14, true, true),
  ('Build Your Own Hamper', 'build-your-own-hamper', 'Handpick items, select luxury packaging, and craft a bespoke hamper.', 'PackageOpen', 15, true, true)
on conflict (slug) do nothing;

insert into public.customization_templates (name, field_key, field_label, field_type, placeholder, helper_text, max_length, price_delta, is_required, is_active)
values
  ('Engraving / Name Inscription', 'engraving_text', 'Custom Engraving / Name', 'text', 'e.g. Forever Yours, A & K', 'Hand-inscribed or laser engraved on your piece', 40, 150, false, true),
  ('Embroidery Monogram Initials', 'monogram_initials', 'Monogram Initials', 'text', 'e.g. R.S.', 'Hand-stitched initials on cuff or pocket (max 6 chars)', 6, 200, false, true),
  ('Custom Reference Photo Upload', 'reference_photo', 'Upload Your Photo', 'image_upload', null, 'Private photo stored securely and accessed only by our artists via signed URLs', null, 0, true, true),
  ('Gift Card Handwritten Note', 'gift_note', 'Handwritten Gift Message', 'textarea', 'Write a heartfelt message for your loved ones...', 'Wax-sealed inside a flamingo boutique envelope', 250, 0, false, true)
on conflict (field_key) do nothing;

insert into public.store_settings (store_name, tagline, support_email, free_shipping_threshold, standard_delivery_charge)
select 'UNO TODO', 'Everything You Love, All in One Place!', 'unotodoonline@gmail.com', 999, 99
where not exists (select 1 from public.store_settings);
