-- Companions now use illustrated art; their descriptions follow the pictures.
update public.shop_items set description = case id
  when 'chick'    then 'Vừa nở đã đội vỏ trứng, quàng khăn đi học cùng Miu.'
  when 'bunny'    then 'Ôm quả dâu tây, tai dài nghe tiếng Anh rõ hơn.'
  when 'penguin'  then 'Đội mũ len, đeo balo, không bỏ buổi học nào.'
  when 'starling' then 'Đội mũ ngủ mà vẫn lấp lánh, bay cạnh Miu.'
  when 'dragon'   then 'Rồng ngọc bích nhỏ, linh vật hiếm cho người học bền bỉ.'
end
where id in ('chick', 'bunny', 'penguin', 'starling', 'dragon');
