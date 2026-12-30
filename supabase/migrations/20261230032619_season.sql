-- ของแต่งลานประจำฤดู 3 ชิ้น (ได้จากเก็บผักครบ ราคา 0): ให้หน้าเยี่ยมฟาร์มรู้จัก ต้องตรงกับ HOME ใน dist/data.mjs
create or replace function farm.homes() returns table (k text, cost integer) language sql immutable set search_path = ''
as $$ values ('fence', 3000), ('bed', 5000), ('scare', 8000), ('lamp', 15000), ('pond', 30000), ('roof1', 4000), ('roof2', 4000), ('roof3', 50000), ('suit1', 15000), ('suit2', 30000), ('suit3', 60000), ('fire', 0), ('kite', 0), ('frog', 0), ('suit4', 0) $$;

-- ผักประจำฤดูโตไวขึ้น 15% เพดานเวลาและเงินต่อวันจึงขยายเท่ากัน คนเล่นหนักจะได้ไม่ติดธงง่ายกว่าเดิม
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
  if (d->>'work')::numeric > (b->>'plots')::numeric * (secs * 5.75 + 57600) then return 'veg'; end if;
  -- สัตว์ในคอกให้ของตามเวลาจริง ชนิดละ 3 ตัว บวกที่ขยายคอก ไม่มีอะไรเร่งได้ (เผื่อ 2 ชั่วโมงเหมือนนาฬิกา และรอบที่ค้างอยู่ก่อนแล้ว)
  if exists (select 1 from farm.herd() q where (coalesce((b->'herd'->>q.k)::numeric, 0) - coalesce((a->'herd'->>q.k)::numeric, 0)) * q.secs > (3 + coalesce((b->'room'->>q.k)::numeric, 0)) * (suspect.secs + 7200 + q.secs)) then return 'herd'; end if;
  -- เงินต่อผัก: ออเดอร์ 1.4 x ชุดกับสัตว์เลี้ยง 1.45 + ดิน 0.2 = ไม่เกิน 2.4 เท่าของราคาขาย
  if (d->>'earned')::numeric > 2.4 * greatest((d->>'veg')::numeric + (a->>'bag')::numeric, 0) + 10 * n + 2000 then return 'earned'; end if;
  -- เพดานรวมต่อเวลาจริง ใช้กับทุกที่มาของเงิน 24 แปลงได้ไม่เกิน 575,000 ต่อวัน แปลงน้อยเพดานต่ำลงตามส่วน
  if (d->>'earned')::numeric > 575000 * greatest((b->>'plots')::numeric, 6) / 24 * (secs / 86400 + 1) then return 'fast'; end if;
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
  if (b->>'work')::numeric > 24 * (secs * 5.75 + 57600) then return 'veg'; end if;
  if exists (select 1 from farm.herd() q where coalesce((b->'herd'->>q.k)::numeric, 0) * q.secs > (3 + coalesce((b->'room'->>q.k)::numeric, 0)) * (sane.secs + 43200 + q.secs)) then return 'herd'; end if;
  if (b->>'bag')::numeric > (b->>'veg')::numeric then return 'bag'; end if; -- ของในตะกร้าต้องเคยเก็บมาก่อน
  if (b->>'earned')::numeric > 2.4 * (b->>'veg')::numeric + 10 * n + 2000 then return 'earned'; end if;
  if (b->>'pulls')::numeric > (b->>'draws')::numeric + 3 then return 'own'; end if;
  select coalesce(sum(round(12 * power(l::numeric, 1.7))), 0) into g from generate_series(1, lv - 1) l;
  if g + (b->>'xp')::numeric > 1.55 * (b->>'vegxp')::numeric + 10 * n + 300 then return 'level'; end if;
  -- เหรียญที่มีกับของที่ซื้อไปแล้ว รวมกันต้องไม่เกินที่หาได้ (สุ่มหักสุทธิครั้งละ 60 เพราะของซ้ำได้เงินคืน คฤหาสน์สุ่มฟรีวันละ 2 ครั้ง)
  if (b->>'coins')::numeric + (b->>'build')::numeric + 60 * greatest((b->>'draws')::numeric - d * coalesce((b->>'free')::int, 1), 0)
    > (b->>'earned')::numeric + 20 * lv + 7.5 * lv * (lv + 1) + least((b->>'loot')::numeric, d * 15000) + least(coalesce((b->>'bred')::numeric, 0), d * 1750) + 1000 * least(floor((b->>'draws')::numeric / 40), 200) + 3000 then return 'coins'; end if;
  return null;
end $$;

revoke all on all functions in schema farm from public, anon, authenticated;
