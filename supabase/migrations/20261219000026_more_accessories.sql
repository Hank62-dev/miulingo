-- Twelve more pieces for Miu (drawn in more-accessories.tsx).
insert into public.shop_items (id, name, description, category, slot, price, emoji, sort_order) values
  ('sprout', 'Mầm cây', 'Học mỗi ngày một ít là mầm lớn lên.', 'accessory', 'head', 60, '🌱', 11),
  ('bunnyears', 'Băng đô tai thỏ', 'Hai chiếc tai dài để nghe tiếng Anh cho rõ.', 'accessory', 'head', 110, '🐰', 26),
  ('nonla', 'Nón lá', 'Nón lá vẽ hoa sen, mang Việt Nam đi khắp nơi.', 'accessory', 'head', 140, '👒', 46),
  ('nightcap', 'Mũ ngủ', 'Học nốt bài này rồi đi ngủ nhé.', 'accessory', 'head', 150, '🌙', 47),
  ('froghat', 'Mũ ếch', 'Ếch xanh ngồi trên đầu, ngày mưa vẫn vui.', 'accessory', 'head', 160, '🐸', 48),
  ('mushroom', 'Mũ nấm', 'Cây nấm đỏ chấm trắng trong truyện cổ tích.', 'accessory', 'head', 170, '🍄', 49),
  ('chef', 'Mũ đầu bếp', 'Đi nhà hàng gọi món bằng tiếng Anh thôi!', 'accessory', 'head', 190, '🧑‍🍳', 52),
  ('grad', 'Mũ tốt nghiệp', 'Dành cho ngày bạn đạt mục tiêu.', 'accessory', 'head', 300, '🎓', 62),
  ('bandaid', 'Băng cá nhân', 'Sai thì sửa, vấp thì dán băng rồi đi tiếp.', 'accessory', 'face', 40, '🩹', 29),
  ('moustache', 'Ria quý ông', 'Good evening, ladies and gentlemen.', 'accessory', 'face', 90, '🥸', 32),
  ('roundshades', 'Kính tròn cổ điển', 'Tròng cam, gọng vàng, rất nghệ sĩ.', 'accessory', 'face', 160, '🟠', 54),
  ('pixelshades', 'Kính pixel', 'Đeo vào là thắng ván game này.', 'accessory', 'face', 240, '😎', 59)
on conflict (id) do nothing;
