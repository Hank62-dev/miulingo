-- Seed: mascot shop. Ids must match the accessories/skins drawn in src/components/mascot.
insert into public.shop_items (id, name, description, category, slot, price, emoji, sort_order) values
  ('bow',        'Nơ hồng',          'Chiếc nơ xinh xắn cho Miu điệu đà.',            'accessory', 'head', 60,  '🎀', 10),
  ('flower',     'Hoa anh đào',      'Một bông hoa nhỏ cài tai.',                      'accessory', 'head', 80,  '🌸', 20),
  ('glasses',    'Kính mọt sách',    'Trông thông thái hẳn ra.',                        'accessory', 'face', 120, '👓', 30),
  ('cap',        'Mũ lưỡi trai',     'Phong cách năng động.',                          'accessory', 'head', 150, '🧢', 40),
  ('headphones', 'Tai nghe',         'Dành cho fan cứng của Xem & Nghe.',              'accessory', 'head', 200, '🎧', 50),
  ('sunglasses', 'Kính râm',         'Ngầu không cần lý do.',                          'accessory', 'face', 250, '🕶️', 60),
  ('crown',      'Vương miện',       'Chỉ dành cho huyền thoại học tập.',              'accessory', 'head', 600, '👑', 70),
  ('snow',       'Lông Tuyết trắng', 'Bộ lông trắng muốt.',                            'skin',      null, 300, '🤍', 110),
  ('mint',       'Lông Bạc hà',      'Mát lạnh và tươi mới.',                          'skin',      null, 350, '🌿', 120),
  ('strawberry', 'Lông Dâu tây',     'Ngọt ngào đậm chất hồng.',                       'skin',      null, 400, '🍓', 130),
  ('midnight',   'Lông Nửa đêm',     'Bí ẩn và cực ngầu.',                             'skin',      null, 500, '🌙', 140)
on conflict (id) do update set name = excluded.name, description = excluded.description, category = excluded.category,
  slot = excluded.slot, price = excluded.price, emoji = excluded.emoji, sort_order = excluded.sort_order;
