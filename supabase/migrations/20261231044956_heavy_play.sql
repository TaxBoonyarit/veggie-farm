-- คนที่เล่นหนักจริงไม่ควรหายจากอันดับ: ขยายเพดานเงินต่อวัน และเผื่อผักที่ปลูกค้างไว้ก่อนเริ่มสัปดาห์แล้วใส่ยาผลยักษ์ (16 เป็น 24 ชั่วโมงต่อแปลง)
-- เพิ่มการนับรอบเก็บแยกชนิดผัก (grown) มาแทนส่วนที่เพดานเงินเดิมเคยจับ
-- กฎอื่นเหมือน 20261230132605_meadow.sql ทุกข้อ
create or replace function farm.digest(save text) returns jsonb language plpgsql immutable set search_path = ''
as $$
declare s jsonb := farm.whole(convert_from(decode(split_part(save, '.', 3), 'base64'), 'UTF8')::jsonb);
begin
  return (with h as (select jsonb_object_agg(q.k, farm.num(s->'made'->q.k)) made, sum(farm.num(s->'made'->q.k) * q.sell) veg, sum(farm.num(s->'made'->q.k) * q.xp) xp, sum(farm.num(s->'goods'->q.k) * q.sell) bag, sum(farm.num(s->'goods'->q.k) * q.xp) bagxp from farm.herd() q)
    select jsonb_build_object('herd', (select made from h), 'grown', jsonb_object_agg(c.k, farm.num(s->'grown'->c.k)),
    'seed', farm.num(s->'seed'), 'run', farm.num(s->'run'), 'hasrun', s ? 'run', 'coins', farm.num(s->'coins'),
    'level', least(farm.num(s->'level'), 999), 'xp', farm.num(s->'xp'),
    'earned', farm.num(s->'total'->'earned'), 'orders', farm.num(s->'total'->'orders'), 'draws', farm.num(s->'total'->'draws'),
    'own', (select count(*) from jsonb_object_keys(coalesce(s->'own', '{}'))),
    'plots', least(jsonb_array_length(s->'plots'), 24), 'loot', farm.num(s->'loot'),
    'pulls', (select coalesce(sum(least(farm.num(o.value), 20) + 1), 0) from jsonb_each(coalesce(s->'own', '{}')) o),
    'build', (select coalesce(sum(round(20 * power(1.25, i - 7)) * 5), 0) from generate_series(7, least(jsonb_array_length(s->'plots'), 24)) i)
      + (array[0, 1000, 7000, 37000])[least(greatest(farm.num(s->'house'), 1), 4)::int]
      + (select coalesce(sum((array[0, 250, 1450, 5450])[least(greatest(farm.num(p->'lv'), 1), 4)::int]), 0) from jsonb_array_elements(s->'plots') p)
      + farm.stock(s) + farm.home_cost(s),
    'free', case when farm.num(s->'home'->'up') >= 2 then 2 else 1 end,
    'stock', farm.stock(s), 'bred', farm.num(s->'ranch'->'sold'), 'room', (select jsonb_object_agg(q.k, least(farm.num(s->'ranch'->'size'->q.k), 3)) from farm.herd() q),
    -- ของทองขายได้ 2 เท่า นับเพิ่มอีก 1 ส่วน: shine = ที่เคยได้, gold = ที่ยังถืออยู่ (ต้องไม่เกินจำนวนที่เก็บได้จริง)
    'shine', (select coalesce(sum(least(farm.num(s->'meadow'->'shine'->q.k), farm.lucky(farm.num(s->'made'->q.k))) * q.sell), 0) from farm.herd() q),
    'gold', (select coalesce(sum(least(farm.num(s->'meadow'->'gold'->q.k), farm.num(s->'meadow'->'shine'->q.k), farm.lucky(farm.num(s->'made'->q.k))) * q.sell), 0) from farm.herd() q),
    -- จำนวนตัวที่มี ตัวที่เกิดในคอก และราคาขายของตัวที่เกิดในคอก ใช้เทียบกับของที่เก็บได้
    'heads', (select jsonb_object_agg(q.k, z.n) from farm.herd() q cross join lateral farm.flock(s, q.k) z),
    'calves', (select jsonb_object_agg(q.k, z.born) from farm.herd() q cross join lateral farm.flock(s, q.k) z),
    'calf', (select coalesce(sum(z.born * q.cost / 4.0), 0) from farm.herd() q cross join lateral farm.flock(s, q.k) z),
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
  -- ผักโตเร็วสุด 1.6 เท่า ผักประจำฤดู 1.15 เท่า ใส่ปุ๋ยทุกแปลง 2 เท่า โชคดีเฉลี่ย 1.4 เท่า = ไม่เกิน 5.75 เท่าของเวลาแปลง
  if (d->>'work')::numeric > (b->>'plots')::numeric * (secs * 5.75 + 86400) then return 'veg'; end if;
  -- นับแยกทีละชนิด: แปลงหนึ่งมีผักค้างสุกรอได้รอบเดียว รอบต่อไปต้องรอโตจริง ผักสั้นจึงใช้เวลาที่เผื่อไว้ข้างบนมาเก็บรัว ๆ ไม่ได้ (เผื่อนาฬิกา 1 ชั่วโมง ผักค้าง 4 เท่าของรอบ)
  if a ? 'grown' and exists (select 1 from farm.crops() c where (coalesce((b->'grown'->>c.k)::numeric, 0) - coalesce((a->'grown'->>c.k)::numeric, 0)) * c.secs > (b->>'plots')::numeric * ((suspect.secs + 3600) * 5.75 + 4 * c.secs)) then return 'veg'; end if;
  -- สัตว์ในคอกให้ของตามเวลาจริง ชนิดละ 3 ตัว บวกที่ขยายคอก ไม่มีอะไรเร่งได้ (เผื่อ 2 ชั่วโมงเหมือนนาฬิกา และรอบที่ค้างอยู่ก่อนแล้ว)
  if exists (select 1 from farm.herd() q where (coalesce((b->'herd'->>q.k)::numeric, 0) - coalesce((a->'herd'->>q.k)::numeric, 0)) * q.secs > (3 + coalesce((b->'room'->>q.k)::numeric, 0)) * (suspect.secs + 7200 + q.secs)) then return 'herd'; end if;
  -- ตั้งแต่ 0.19 จดจำนวนตัวมากสุดที่เซิร์ฟเวอร์เห็นในช่วงที่เทียบ (peak) ของต้องมาจากสัตว์ที่มีจริง เผื่อให้ 1 ตัว และลูกเกิดได้ไม่เกินชนิดละตัวต่อวัน
  if a ? 'heads' and b ? 'peak' and exists (select 1 from farm.herd() q where (coalesce((b->'herd'->>q.k)::numeric, 0) - coalesce((a->'herd'->>q.k)::numeric, 0)) * q.secs > (1 + greatest((a->'heads'->>q.k)::numeric, (b->'peak'->>q.k)::numeric)) * (suspect.secs + 7200 + q.secs)
    or (b->'calves'->>q.k)::numeric - (a->'calves'->>q.k)::numeric > suspect.secs / 86400 + 2) then return 'herd'; end if;
  -- เงินต่อผัก: ออเดอร์ 1.4 x ชุดกับสัตว์เลี้ยง 1.45 + ดิน 0.2 = ไม่เกิน 2.4 เท่าของราคาขาย
  if (d->>'earned')::numeric > 2.4 * (greatest((d->>'veg')::numeric + (a->>'bag')::numeric, 0) + greatest(coalesce((b->>'shine')::numeric, 0) - coalesce((a->>'shine')::numeric, 0), 0) + 2 * coalesce((a->>'gold')::numeric, 0)) + 10 * n + 2000 then return 'earned'; end if;
  -- เพดานรวมต่อเวลาจริง ใช้กับทุกที่มาของเงิน 24 แปลงได้ไม่เกิน 1,600,000 ต่อวัน (คนเล่นผักกาดเต็มไร่ ชุดดีสุด วันละ 12 ชั่วโมงยังไม่ถึง คนเสกผักโดนกฎนับรอบข้างบนก่อน) แปลงน้อยเพดานต่ำลงตามส่วน ไม่มี grown ใช้เพดานเดิม
  if (d->>'earned')::numeric > (case when a ? 'grown' then 1600000 else 575000 end) * greatest((b->>'plots')::numeric, 6) / 24 * (secs / 86400 + 1) + 3 * (greatest((a->>'bag')::numeric, 0) + 2 * coalesce((a->>'gold')::numeric, 0)) then return 'fast'; end if;
  -- เหรียญที่ไม่ได้มาจากผัก: เลเวลอัป เงินคืนจากของซ้ำ และขายสัตว์ (stock ลดลงคือตัวที่ซื้อมา bred คือตัวที่เกิดในคอก ไม่เกินคอกเต็มสองชนิดบวกวันละตัว)
  g := case when lb > la then 20 * (lb - la) + 7.5 * (lb::numeric * (lb + 1) - la::numeric * (la + 1)) else 0 end;
  if (d->>'coins')::numeric > greatest((d->>'earned')::numeric, 0) + g + 120 * greatest((d->>'draws')::numeric, 0) + 3000
    + (case when a ? 'stock' then greatest((a->>'stock')::numeric - (b->>'stock')::numeric, 0) else 10500 end) + least(greatest((b->>'bred')::numeric - coalesce((a->>'bred')::numeric, 0), 0), case when a ? 'calf' then (a->>'calf')::numeric + farm.bred(lb) * (2 + suspect.secs / 172800) else farm.bred(lb) * (6 + suspect.secs / 172800) end) then return 'coins'; end if;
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
  if (b->>'work')::numeric > 24 * (secs * 5.75 + 86400) then return 'veg'; end if;
  if exists (select 1 from farm.herd() q where coalesce((b->'herd'->>q.k)::numeric, 0) * q.secs > (3 + coalesce((b->'room'->>q.k)::numeric, 0)) * (sane.secs + 43200 + q.secs)) then return 'herd'; end if;
  if (b->>'bag')::numeric > (b->>'veg')::numeric then return 'bag'; end if; -- ของในตะกร้าต้องเคยเก็บมาก่อน
  if (b->>'earned')::numeric > 2.4 * ((b->>'veg')::numeric + coalesce((b->>'shine')::numeric, 0)) + 10 * n + 2000 then return 'earned'; end if;
  if (b->>'pulls')::numeric > (b->>'draws')::numeric + 3 then return 'own'; end if;
  select coalesce(sum(round(12 * power(l::numeric, 1.7))), 0) into g from generate_series(1, lv - 1) l;
  if g + (b->>'xp')::numeric > 1.55 * (b->>'vegxp')::numeric + 10 * n + 300 then return 'level'; end if;
  -- เหรียญที่มีกับของที่ซื้อไปแล้ว รวมกันต้องไม่เกินที่หาได้ (สุ่มหักสุทธิครั้งละ 60 เพราะของซ้ำได้เงินคืน คฤหาสน์สุ่มฟรีวันละ 2 ครั้ง)
  if (b->>'coins')::numeric + (b->>'build')::numeric + 60 * greatest((b->>'draws')::numeric - d * coalesce((b->>'free')::int, 1), 0)
    > (b->>'earned')::numeric + 20 * lv + 7.5 * lv * (lv + 1) + least((b->>'loot')::numeric, d * 15000) + least(coalesce((b->>'bred')::numeric, 0), least(d, 6 + d / 2) * farm.bred(lv)) + 1000 * least(floor((b->>'draws')::numeric / 40), 200) + 3000 then return 'coins'; end if;
  return null;
end $$;

revoke all on all functions in schema farm from public, anon, authenticated;

-- ฟาร์มที่เล่นอยู่ให้ใช้กฎใหม่ได้เลย ไม่ต้องรอสัปดาห์หน้า: เริ่มนับรอบเก็บผักจากเซฟล่าสุด (ไม่แตะเซฟ คะแนน หรือธง)
update public.farms f set base = f.base || jsonb_build_object('grown', d.g), stats = f.stats || jsonb_build_object('grown', d.g)
  from (select x.id, farm.digest(x.save)->'grown' g from public.farms x where x.base is not null and x.stats is not null and x.flag is distinct from 'read') d
  where d.id = f.id and jsonb_typeof(d.g) = 'object' and not f.base ? 'grown' and f.base->>'seed' = f.stats->>'seed';
