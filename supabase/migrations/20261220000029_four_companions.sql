-- Four more companions (pictures in public/images/companions).
insert into public.shop_items (id, name, description, category, slot, price, emoji, sort_order) values
  ('frog',  'Ếch con Bèo',   'Cười toe từ sáng tới tối, đeo chuông cho dễ tìm.', 'accessory', 'pet', 120, '🐸', 81),
  ('fox',   'Cáo con Cam',   'Nhanh trí, nghe một lần là nhớ từ mới.',           'accessory', 'pet', 160, '🦊', 83),
  ('owl',   'Cú mèo Khuya',  'Thức cùng bạn những tối học muộn.',                'accessory', 'pet', 220, '🦉', 85),
  ('panda', 'Gấu trúc Trúc', 'Ăn măng, ôm Miu và học tiếng Anh.',            'accessory', 'pet', 350, '🐼', 87)
on conflict (id) do nothing;
