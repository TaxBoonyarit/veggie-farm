-- สัตว์เลี้ยงสายแสบและชุดเข้าคู่ (ชิ้นที่ 6-10) ตัวเลขต้องตรงกับ STEAL ใน dist/data.mjs
create or replace function farm.duty() returns table (guards integer[], police integer, pets integer[], most integer, take integer) language sql immutable set search_path = ''
as $$ select array[50, 75, 100], 60, array[20, 30, 40, 55, 70, 35, 45, 55, 65, 75], 85, 5 $$;
-- extra = หยิบเพิ่ม slip = หลบยามที่กันไม่ถึง 100% dodge = หลบตำรวจ เรียงตามตัวสัตว์ suit = หมวกกับชุดเข้าคู่
create function farm.tricks() returns table (extra integer[], slip integer[], dodge integer[], suit integer) language sql immutable set search_path = ''
as $$ select array[0, 0, 0, 0, 0, 0, 0, 1, 0, 2], array[0, 0, 0, 0, 0, 0, 0, 0, 25, 0], array[0, 0, 0, 0, 0, 0, 0, 0, 0, 25], 5 $$;

create or replace function farm.outfit(save text) returns jsonb language plpgsql immutable set search_path = ''
as $$
declare s jsonb := convert_from(decode(split_part(save, '.', 3), 'base64'), 'UTF8')::jsonb;
begin
  return (select jsonb_object_agg(k, least(farm.num(s->'on'->k), 10)) from unnest(array['hat', 'shirt', 'shoes', 'pet', 'neck']) k);
exception when others then return null;
end $$;

create or replace function farm.watch(save text) returns jsonb language plpgsql stable set search_path = ''
as $$
declare s jsonb := convert_from(decode(split_part(save, '.', 3), 'base64'), 'UTF8')::jsonb; q record; t numeric := extract(epoch from now()) * 1000;
  pet integer := least(farm.num(s->'on'->'pet'), 10); hat integer := least(farm.num(s->'on'->'hat'), 10); suit integer := 0;
begin
  select * into q from farm.duty();
  if pet > 0 and not coalesce(s->'own' ? ('pet' || (pet - 1)), false) then pet := 0; end if;
  if hat > 5 and hat = farm.num(s->'on'->'shirt') and s->'own' ? ('hat' || (hat - 1)) and s->'own' ? ('shirt' || (hat - 1)) then suit := (select x.suit from farm.tricks() x); end if;
  return jsonb_build_object(
    'guard', case when farm.num(s->'guard'->'until') between t and t + 90000000 then coalesce(q.guards[least(farm.num(s->'guard'->'k'), 2)::int + 1], 0) else 0 end,
    'police', farm.num(s->'police') between t and t + 90000000,
    'pet', pet,
    'steal', case when pet > 0 then least(q.pets[pet] + least(farm.num(s->'own'->('pet' || (pet - 1))), 10) + suit, q.most) else 0 end,
    'basket', coalesce(s->'basket', '{}'));
exception when others then return '{"guard": 0, "police": false, "pet": 0, "steal": 0, "basket": {}}';
end $$;

-- คืน r: ok block caught miss (left = วันนี้ไปได้อีก) name low gone self young same spent full storm nopet empty
create or replace function public.farm_act(code text, pub uuid, kind text) returns json
language plpgsql security definer set search_path = ''
as $$
declare me public.farms; f public.farms; q record; d record; t record; mine jsonb; his jsonb; loot record; today date := (now() at time zone 'Asia/Bangkok')::date; used integer; st text := 'hit'; pay integer := 0; cnt integer := 0; won integer := 0; crop text; pet integer := 0;
begin
  if code is null or code !~ '^[A-Z2-9]{25}$' or not coalesce(kind in ('worm', 'locust', 'drought', 'storm', 'steal'), false) then raise exception 'bad request' using errcode = '22023'; end if;
  select * into q from farm.prank_rule();
  select * into d from farm.duty();
  select * into t from farm.tricks();
  select * into me from public.farms x where x.id = sha256(convert_to(code, 'UTF8'));
  if me.id is null or me.title is null then return json_build_object('r', 'name'); end if;
  if coalesce((me.stats->>'level')::int, 0) < q.lv then return json_build_object('r', 'low'); end if;
  select * into f from public.farms x where x.pub = farm_act.pub and x.title is not null;
  if f.id is null then return json_build_object('r', 'gone'); end if;
  if f.id = me.id then return json_build_object('r', 'self'); end if;
  if coalesce((f.stats->>'level')::int, 0) < q.lv then return json_build_object('r', 'young'); end if;
  perform pg_advisory_xact_lock(7301, 1); -- นับกับเพิ่มต้องไม่แข่งกัน กดพร้อมกันหลายเครื่องก็ไม่เกินโควตา
  select count(*) into used from farm.pranks w where w.day = today and w.sender = me.id;
  if exists (select 1 from farm.pranks w where w.day = today and w.sender = me.id and w.target = f.id) then return json_build_object('r', 'same'); end if;
  if used >= q.sends then return json_build_object('r', 'spent'); end if;
  if (select count(*) from farm.pranks w where w.day = today and w.target = f.id) >= q.takes then return json_build_object('r', 'full'); end if;
  if farm_act.kind = 'storm' and (select count(*) from farm.pranks w where w.day = today and w.target = f.id and w.kind = 'storm') >= q.storms then return json_build_object('r', 'storm'); end if;
  his := farm.watch(f.save);
  if farm_act.kind = 'steal' then
    mine := farm.watch(me.save);
    pet := (mine->>'pet')::int;
    if (mine->>'steal')::int = 0 then return json_build_object('r', 'nopet'); end if;
    select c.k, c.sell, farm.num(his->'basket'->c.k) have into loot from farm.crops() c where farm.num(his->'basket'->c.k) >= 1 order by c.sell * least(ceil(farm.num(his->'basket'->c.k) / 5), d.take) desc limit 1;
    if not found then return json_build_object('r', 'empty'); end if;
  end if;
  if (his->>'police')::boolean and random() * 100 < d.police and (pet = 0 or random() * 100 >= t.dodge[pet]) then
    st := 'caught'; -- ปรับได้ไม่เกินเหรียญที่คนร้ายมี
    select least(x.fine, coalesce((me.stats->>'coins')::numeric, 0))::int into pay from farm.fines() x where x.kind = farm_act.kind;
  elsif random() * 100 < (his->>'guard')::int and (pet = 0 or (his->>'guard')::int >= 100 or random() * 100 >= t.slip[pet]) then st := 'block';
  elsif farm_act.kind = 'steal' then
    if random() * 100 < (mine->>'steal')::int then crop := loot.k; cnt := least(least(ceil(loot.have / 5), d.take) + t.extra[pet], loot.have)::int; won := cnt * loot.sell; else st := 'miss'; end if;
  end if;
  insert into farm.pranks (day, sender, target, kind, state, fine, veg, n, gain) values (today, me.id, f.id, farm_act.kind, st, pay, crop, cnt, won);
  delete from farm.pranks w where w.day < today - 10;
  return json_build_object('r', case st when 'hit' then 'ok' else st end, 'left', q.sends - used - 1, 'fine', pay, 'veg', crop, 'n', cnt, 'gain', won);
end $$;

revoke all on all functions in schema farm from public, anon, authenticated;
revoke all on function public.farm_act(text, uuid, text) from public, authenticated;
grant execute on function public.farm_act(text, uuid, text) to anon;
