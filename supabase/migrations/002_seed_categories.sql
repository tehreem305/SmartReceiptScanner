-- Smart Receipt Scanner — Seed Default Global Categories
-- Idempotent: safe to run multiple times.

insert into public.categories (user_id, name, icon, color, is_default)
values
  (null, 'Shopping',      'bag-handle-outline',    '#42D6BE', true),
  (null, 'Groceries',     'cart-outline',          '#34D399', true),
  (null, 'Food & Dining', 'restaurant-outline',    '#F5B85C', true),
  (null, 'Transport',     'car-outline',           '#6CA8FF', true),
  (null, 'Bills',         'flash-outline',         '#FB923C', true),
  (null, 'Health',        'medkit-outline',        '#F08080', true),
  (null, 'Education',     'school-outline',        '#B18AFF', true),
  (null, 'Entertainment', 'film-outline',          '#EC4899', true),
  (null, 'Other',         'ellipsis-horizontal',   '#94A3B8', true)
on conflict do nothing;
