-- คอก 0.15: ขยายคอกได้ถึง 6 ตัว มีลูกเอง ขายสัตว์คืน ตัวตรวจต้องรู้จัก ไม่งั้นคนเล่นปกติติดธง
-- ค่าขยายคอกต้องตรงกับ room ใน dist/data.mjs (tests/board.test.mjs ตรวจให้) เลข 1750 = ขายลูกไก่กับลูกแกะที่โตแล้วได้อย่างละตัวต่อวัน
create function farm.rooms() returns table (k text, room integer[]) language sql immutable set search_path = ''
as $$ values ('hen', array[1000, 2000, 3000]), ('duck', array[2500, 5000, 7500]), ('sheep', array[5000, 10000, 15000]), ('cow', array[15000, 30000, 45000]) $$;

-- เงินที่จ่ายไปกับคอก: ตัวที่ซื้อมา (ไม่นับที่เกิดเอง) กับค่าขยาย
create function farm.stock(s jsonb) returns numeric language sql immutable set search_path = ''
as $$ select coalesce(sum(q.cost * greatest(z.n - z.born, 0) + z.room), 0) from farm.herd() q join farm.rooms() m on m.k = q.k cross join lateral (select
  least(jsonb_array_length(case when jsonb_typeof(s->'barn'->q.k) = 'array' then s->'barn'->q.k else '[]' end), 6) n,
  (select count(*) from jsonb_array_elements(case when jsonb_typeof(s->'ranch'->q.k) = 'array' then s->'ranch'->q.k else '[]' end) with ordinality p(v, i) where p.v->'born' = 'true' and p.i <= jsonb_array_length(case when jsonb_typeof(s->'barn'->q.k) = 'array' then s->'barn'->q.k else '[]' end)) born,
  (select coalesce(sum(c), 0) from unnest(m.room[1:least(farm.num(s->'ranch'->'size'->q.k), 3)::int]) c) room) z $$;

create or replace function farm.digest(save text) returns jsonb language plpgsql immutable set search_path = ''
as $$
declare s jsonb := convert_from(decode(split_part(save, '.', 3), 'base64'), 'UTF8')::jsonb;
begin
  return (with h as (select jsonb_object_agg(q.k, farm.num(s->'made'->q.k)) made, sum(farm.num(s->'made'->q.k) * q.sell) veg, sum(farm.num(s->'made'->q.k) * q.xp) xp, sum(farm.num(s->'goods'->q.k) * q.sell) bag, sum(farm.num(s->'goods'->q.k) * q.xp) bagxp from farm.herd() q)
    select jsonb_build_object('herd', (select made from h),
    'seed', farm.num(s->'seed'), 'run', farm.num(s->'run'), 'hasrun', s ? 'run', 'coins', farm.num(s->'coins'),
    'level', least(farm.num(s->'level'), 999), 'xp', farm.num(s->'xp'),
    'earned', farm.num(s->'total'->'earned'), 'orders', farm.num(s->'total'->'orders'), 'draws', farm.num(s->'total'->'draws'),
    'own', (select count(*) from jsonb_object_keys(coalesce(s->'own', '{}'))),
    'plots', least(jsonb_array_length(s->'plots'), 24), 'loot', farm.num(s->'loot'),
    'pulls', (select coalesce(sum(least(farm.num(o.value), 20) + 1), 0) from jsonb_each(coalesce(s->'own', '{}')) o),
    'build', (select coalesce(sum(round(20 * power(1.25, i - 7)) * 5), 0) from generate_series(7, least(jsonb_array_length(s->'plots'), 24)) i)
      + (array[0, 1000, 7000, 37000])[least(greatest(farm.num(s->'house'), 1), 4)::int]
      + (select coalesce(sum((array[0, 250, 1450, 5450])[least(greatest(farm.num(p->'lv'), 1), 4)::int]), 0) from jsonb_array_elements(s->'plots') p)
      + farm.stock(s),
    'stock', farm.stock(s), 'bred', farm.num(s->'ranch'->'sold'), 'room', (select jsonb_object_agg(q.k, least(farm.num(s->'ranch'->'size'->q.k), 3)) from farm.herd() q),
    'work', sum(farm.num(s->'grown'->c.k) * c.secs), 'veg', sum(farm.num(s->'grown'->c.k) * c.sell) + (select veg from h), 'vegxp', sum(farm.num(s->'grown'->c.k) * c.xp) + (select xp from h),
    'bag', sum(farm.num(s->'basket'->c.k) * c.sell) + (select bag from h), 'bagxp', sum(farm.num(s->'basket'->c.k) * c.xp) + (select bagxp from h)) from farm.crops() c);
end $$;

create or replace function farm.suspect(a jsonb, b jsonb, secs numeric) returns text language plpgsql immutable set search_path = ''
as $$
declare
  d jsonb := (select jsonb_object_agg(k, (b->>k)::numeric - (a->>k)::numeric) from unnest(array['run','coins','earned','orders','draws','own','work','veg','vegxp']) k);
  n numeric; g numeric; la integer := (a->>'level')::int; lb integer := (b->>'level')::int;
begin
  -- ออเดอร์หนึ่งใบใช้ผักอย่างน้อย 1 หน่วย ราคาต่ำสุด 9 จำนวนใบที่อ้างจึงเกินผักที่มีไม่ได้
  n := least(greatest((d->>'orders')::numeric, 0), greatest((d->>'veg')::numeric + (a->>'bag')::numeric, 0) / 9);
  -- เวลาในเกมเดินเร็วกว่าเวลาเซิร์ฟเวอร์ (เผื่อ 2 ชั่วโมง)
  if (a->>'hasrun')::boolean and (d->>'run')::numeric > secs + 7200 then return 'time'; end if;
  -- ผักโตเร็วสุด 1.6 เท่า ใส่ปุ๋ยทุกแปลง 2 เท่า โชคดีเฉลี่ย 1.4 เท่า = ไม่เกิน 5 เท่าของเวลาแปลง
  if (d->>'work')::numeric > (b->>'plots')::numeric * (secs * 5 + 57600) then return 'veg'; end if;
  -- สัตว์ในคอกให้ของตามเวลาจริง ชนิดละ 3 ตัว บวกที่ขยายคอก ไม่มีอะไรเร่งได้ (เผื่อ 2 ชั่วโมงเหมือนนาฬิกา และรอบที่ค้างอยู่ก่อนแล้ว)
  if exists (select 1 from farm.herd() q where (coalesce((b->'herd'->>q.k)::numeric, 0) - coalesce((a->'herd'->>q.k)::numeric, 0)) * q.secs > (3 + coalesce((b->'room'->>q.k)::numeric, 0)) * (suspect.secs + 7200 + q.secs)) then return 'herd'; end if;
  -- เงินต่อผัก: ออเดอร์ 1.4 x ชุดกับสัตว์เลี้ยง 1.45 + ดิน 0.2 = ไม่เกิน 2.4 เท่าของราคาขาย
  if (d->>'earned')::numeric > 2.4 * greatest((d->>'veg')::numeric + (a->>'bag')::numeric, 0) + 10 * n + 2000 then return 'earned'; end if;
  -- เพดานรวมต่อเวลาจริง ใช้กับทุกที่มาของเงิน 24 แปลงได้ไม่เกิน 500,000 ต่อวัน แปลงน้อยเพดานต่ำลงตามส่วน
  if (d->>'earned')::numeric > 500000 * greatest((b->>'plots')::numeric, 6) / 24 * (secs / 86400 + 1) then return 'fast'; end if;
  -- เหรียญที่ไม่ได้มาจากผัก: เลเวลอัป เงินคืนจากของซ้ำ และขายสัตว์ (stock ลดลงคือตัวที่ซื้อมา bred คือตัวที่เกิดในคอก ไม่เกินคอกเต็มสองชนิดบวกวันละตัว)
  g := case when lb > la then 20 * (lb - la) + 7.5 * (lb::numeric * (lb + 1) - la::numeric * (la + 1)) else 0 end;
  if (d->>'coins')::numeric > greatest((d->>'earned')::numeric, 0) + g + 120 * greatest((d->>'draws')::numeric, 0) + 3000
    + (case when a ? 'stock' then greatest((a->>'stock')::numeric - (b->>'stock')::numeric, 0) else 10500 end) + least(greatest((b->>'bred')::numeric - coalesce((a->>'bred')::numeric, 0), 0), 10500 + suspect.secs / 86400 * 1750) then return 'coins'; end if;
  if lb > la then
    select sum(round(12 * power(l::numeric, 1.7))) into g from generate_series(la, lb - 1) l;
    if g + (b->>'xp')::numeric - (a->>'xp')::numeric > 1.55 * greatest((d->>'vegxp')::numeric + (a->>'bagxp')::numeric, 0) + 10 * n + 300 then return 'level'; end if;
  end if;
  if (d->>'own')::numeric > greatest((d->>'draws')::numeric, 0) + 1 then return 'own'; end if;
  return null;
end $$;

create or replace function farm.sane(b jsonb, secs numeric) returns text language plpgsql immutable set search_path = ''
as $$
declare n numeric := least((b->>'orders')::numeric, (b->>'veg')::numeric / 9); lv integer := (b->>'level')::int; g numeric; d numeric := ceil(secs / 86400) + 2;
begin
  if (b->>'work')::numeric > 24 * (secs * 5 + 57600) then return 'veg'; end if;
  if exists (select 1 from farm.herd() q where coalesce((b->'herd'->>q.k)::numeric, 0) * q.secs > (3 + coalesce((b->'room'->>q.k)::numeric, 0)) * (sane.secs + 43200 + q.secs)) then return 'herd'; end if;
  if (b->>'bag')::numeric > (b->>'veg')::numeric then return 'bag'; end if; -- ของในตะกร้าต้องเคยเก็บมาก่อน
  if (b->>'earned')::numeric > 2.4 * (b->>'veg')::numeric + 10 * n + 2000 then return 'earned'; end if;
  if (b->>'pulls')::numeric > (b->>'draws')::numeric + 3 then return 'own'; end if;
  select coalesce(sum(round(12 * power(l::numeric, 1.7))), 0) into g from generate_series(1, lv - 1) l;
  if g + (b->>'xp')::numeric > 1.55 * (b->>'vegxp')::numeric + 10 * n + 300 then return 'level'; end if;
  -- เหรียญที่มีกับของที่ซื้อไปแล้ว รวมกันต้องไม่เกินที่หาได้ (สุ่มหักสุทธิครั้งละ 60 เพราะของซ้ำได้เงินคืน)
  if (b->>'coins')::numeric + (b->>'build')::numeric + 60 * greatest((b->>'draws')::numeric - d, 0)
    > (b->>'earned')::numeric + 20 * lv + 7.5 * lv * (lv + 1) + least((b->>'loot')::numeric, d * 15000) + least(coalesce((b->>'bred')::numeric, 0), d * 1750) + 1000 * least(floor((b->>'draws')::numeric / 40), 200) + 3000 then return 'coins'; end if;
  return null;
end $$;

create or replace function public.farm_visit(pub uuid) returns json
language plpgsql stable security definer set search_path = ''
as $$
declare f public.farms; s jsonb;
begin
  select * into f from public.farms x where x.pub = farm_visit.pub and x.title is not null and x.name is not null;
  if not found then return null; end if;
  s := convert_from(decode(split_part(f.save, '.', 3), 'base64'), 'UTF8')::jsonb;
  return json_build_object('title', f.title, 'age', floor(extract(epoch from now() - f.updated_at)),
    'level', least(farm.num(s->'level'), 999), 'house', farm.num(s->'house'), 'harvest', farm.num(s->'total'->'harvest'), 'orders', farm.num(s->'total'->'orders'),
    'on', (select json_object_agg(k, farm.num(s->'on'->k)) from unnest(array['hat', 'shirt', 'shoes', 'pet', 'neck']) k),
    'barn', (select json_object_agg(q.k, (select json_agg(json_build_object('fed', p->'fed' = 'true', 'done', farm.num(p->'done')) order by i) from jsonb_array_elements(s->'barn'->q.k) with ordinality z(p, i) where i <= 6)) from farm.herd() q where jsonb_typeof(s->'barn'->q.k) = 'array'),
    'ranch', (select json_build_object('size', json_object_agg(q.k, 3)) from farm.herd() q)::jsonb || (select coalesce(jsonb_object_agg(q.k, (select jsonb_agg(jsonb_build_object('sick', p->'sick' = 'true', 'baby', farm.num(p->'baby')) order by i) from jsonb_array_elements(s->'ranch'->q.k) with ordinality z(p, i) where i <= 6)), '{}') from farm.herd() q where jsonb_typeof(s->'ranch'->q.k) = 'array'),
    'plots', (select json_agg(json_build_object('lv', farm.num(p->'lv'), 'k', left(p->>'k', 10), 'done', farm.num(p->'done'), 'wet', p->'wet' = 'true') order by i)
      from jsonb_array_elements(s->'plots') with ordinality q(p, i) where i <= 24));
exception when others then return null;
end $$;

revoke all on all functions in schema farm from public, anon, authenticated;
