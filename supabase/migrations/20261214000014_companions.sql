-- The neck slot becomes "Linh vật": a small companion who stands beside Miu.
-- Nobody owned or wore a neck piece, so they are simply retired.

alter table public.shop_items drop constraint if exists shop_items_slot_check;
delete from public.shop_items where slot = 'neck';
alter table public.shop_items add constraint shop_items_slot_check check (slot in ('head', 'face', 'pet'));

insert into public.shop_items (id, name, description, category, slot, price, emoji, sort_order) values
  ('chick',    'Gà con Bông',     'Lon ton theo Miu đi học mỗi ngày.',        'accessory', 'pet',  90, '🐥', 80),
  ('bunny',    'Thỏ Mochi',       'Tai dài để nghe tiếng Anh rõ hơn.',        'accessory', 'pet', 140, '🐰', 82),
  ('penguin',  'Cánh cụt Pin',    'Đội mũ len hồng, không bỏ buổi học nào.', 'accessory', 'pet', 180, '🐧', 84),
  ('starling', 'Sao nhỏ Lấp lánh', 'Bay lơ lửng cạnh Miu, sáng nhất lúc học.', 'accessory', 'pet', 260, '⭐', 86),
  ('dragon',   'Rồng con Ngọc',   'Linh vật hiếm cho người học bền bỉ.',      'accessory', 'pet', 450, '🐲', 88)
on conflict (id) do update set name = excluded.name, description = excluded.description, category = excluded.category,
  slot = excluded.slot, price = excluded.price, emoji = excluded.emoji, sort_order = excluded.sort_order;

-- Saved outfits: the neck key turns into an empty pet key.
update public.profiles set mascot_config = (mascot_config - 'neck') || '{"pet": "none"}'::jsonb
where not (mascot_config ? 'pet');
alter table public.profiles alter column mascot_config set default '{"skin": "default", "head": "none", "face": "none", "pet": "none"}';

drop function if exists public.save_outfit(text, text, text, text);

-- Wear a whole outfit: every piece must be owned and fit its slot ('none' / 'default' take it off).
create function public.save_outfit(p_skin text, p_head text, p_face text, p_pet text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_piece record;
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  select * into v_profile from public.profiles where id = v_uid for update;

  for v_piece in
    select * from (values ('skin', p_skin), ('head', p_head), ('face', p_face), ('pet', p_pet)) as t(slot, item)
  loop
    if v_piece.item is null then raise exception 'invalid outfit'; end if;
    continue when v_piece.item = case v_piece.slot when 'skin' then 'default' else 'none' end;
    if not exists (
      select 1 from public.shop_items i
      where i.id = v_piece.item
        and (case when v_piece.slot = 'skin' then i.category = 'skin' else i.slot = v_piece.slot end)
    ) then raise exception 'item does not fit slot'; end if;
    if not (v_piece.item = any (v_profile.owned_items)) then raise exception 'item not owned'; end if;
  end loop;

  update public.profiles
  set mascot_config = jsonb_build_object('skin', p_skin, 'head', p_head, 'face', p_face, 'pet', p_pet)
  where id = v_uid
  returning * into v_profile;

  return v_profile.mascot_config;
end;
$$;

revoke execute on function public.save_outfit(text, text, text, text) from public, anon;
grant execute on function public.save_outfit(text, text, text, text) to authenticated;
