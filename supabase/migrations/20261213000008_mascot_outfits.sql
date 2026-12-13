-- Outfits: Miu wears one accessory per slot (head, face, neck) plus a fur, so pieces combine.

alter table public.shop_items add column if not exists slot text check (slot in ('head', 'face', 'neck'));
update public.shop_items set slot = case when id in ('glasses', 'sunglasses') then 'face' else 'head' end
where category = 'accessory' and slot is null;
alter table public.shop_items add constraint shop_items_slot_fits check ((category = 'accessory') = (slot is not null));

insert into public.shop_items (id, name, description, category, slot, price, emoji, sort_order) values
  ('starclip',    'Kẹp tóc ngôi sao', 'Hai ngôi sao lấp lánh cài bên tai.',         'accessory', 'head', 70,  '⭐', 12),
  ('party',       'Mũ tiệc',          'Ngày nào học xong cũng là một bữa tiệc.',     'accessory', 'head', 90,  '🥳', 25),
  ('beret',       'Mũ nồi họa sĩ',    'Nghiêng một chút cho có gu.',                'accessory', 'head', 130, '🎨', 45),
  ('halo',        'Vầng hào quang',   'Ngoan như thiên thần, chăm như mèo.',        'accessory', 'head', 350, '😇', 65),
  ('cheekhearts', 'Hình dán má tim',  'Hai trái tim nhỏ trên má.',                  'accessory', 'face', 50,  '💕', 31),
  ('monocle',     'Kính một mắt',     'Quý ngài mèo đọc sách.',                     'accessory', 'face', 180, '🧐', 55),
  ('starshades',  'Kính ngôi sao',    'Lên sân khấu là phải nổi bật.',              'accessory', 'face', 220, '🤩', 58),
  ('bowtie',      'Nơ cổ lịch lãm',   'Chỉnh tề cho buổi trình diễn.',              'accessory', 'neck', 100, '🎩', 80),
  ('scarf',       'Khăn len',         'Ấm áp những ngày học khuya.',                'accessory', 'neck', 140, '🧣', 85),
  ('lei',         'Vòng hoa',         'Một chuỗi hoa rực rỡ quanh cổ.',             'accessory', 'neck', 160, '🌺', 90),
  ('pearls',      'Chuỗi ngọc trai',  'Sang trọng từng hạt.',                       'accessory', 'neck', 280, '🦪', 95)
on conflict (id) do update set name = excluded.name, description = excluded.description, category = excluded.category,
  slot = excluded.slot, price = excluded.price, emoji = excluded.emoji, sort_order = excluded.sort_order;

-- Move each saved single accessory into its slot.
update public.profiles p set mascot_config = jsonb_build_object(
  'skin', coalesce(p.mascot_config ->> 'skin', 'default'),
  'head', coalesce((select i.id from public.shop_items i where i.id = p.mascot_config ->> 'accessory' and i.slot = 'head'), 'none'),
  'face', coalesce((select i.id from public.shop_items i where i.id = p.mascot_config ->> 'accessory' and i.slot = 'face'), 'none'),
  'neck', 'none'
)
where p.mascot_config ? 'accessory';
alter table public.profiles alter column mascot_config set default '{"skin": "default", "head": "none", "face": "none", "neck": "none"}';

-- Buy several pieces at once (all or nothing).
create or replace function public.buy_items(p_item_ids text[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_ids text[];
  v_total integer;
  v_found integer;
  v_profile public.profiles%rowtype;
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  select coalesce(array_agg(distinct x), '{}') into v_ids from unnest(p_item_ids) as x;
  if cardinality(v_ids) = 0 or cardinality(v_ids) > 20 then raise exception 'item not found'; end if;

  select count(*), coalesce(sum(price), 0) into v_found, v_total from public.shop_items where id = any (v_ids);
  if v_found <> cardinality(v_ids) then raise exception 'item not found'; end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if v_profile.owned_items && v_ids then raise exception 'already owned'; end if;
  if v_profile.coins < v_total then raise exception 'not enough coins'; end if;

  update public.profiles
  set coins = coins - v_total,
      owned_items = owned_items || v_ids
  where id = v_uid
  returning * into v_profile;

  return jsonb_build_object('coins', v_profile.coins, 'owned_items', to_jsonb(v_profile.owned_items));
end;
$$;

-- Wear a whole outfit: every piece must be owned and fit its slot ('none' / 'default' take it off).
create or replace function public.save_outfit(p_skin text, p_head text, p_face text, p_neck text)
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
    select * from (values ('skin', p_skin), ('head', p_head), ('face', p_face), ('neck', p_neck)) as t(slot, item)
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
  set mascot_config = jsonb_build_object('skin', p_skin, 'head', p_head, 'face', p_face, 'neck', p_neck)
  where id = v_uid
  returning * into v_profile;

  return v_profile.mascot_config;
end;
$$;

drop function if exists public.equip_item(text, text);
drop function if exists public.buy_item(text);

revoke execute on function public.buy_items(text[]) from public, anon;
revoke execute on function public.save_outfit(text, text, text, text) from public, anon;
grant execute on function public.buy_items(text[]) to authenticated;
grant execute on function public.save_outfit(text, text, text, text) to authenticated;
