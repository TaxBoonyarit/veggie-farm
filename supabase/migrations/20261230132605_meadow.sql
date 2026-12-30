-- คอกสัตว์ 0.19: เป็ด วัว ควาย เปิดให้เลี้ยง (ราคาต้องตรงกับ ANIMALS ใน dist/data.mjs tests/board.test.mjs ตรวจให้)
-- ของทองขายได้ 2 เท่า จำนวนชิ้นยังนับตามเวลาจริงเหมือนเดิม
create or replace function farm.herd() returns table (k text, secs integer, sell integer, xp integer, cost integer) language sql immutable set search_path = ''
as $$ values ('hen', 14400, 100, 6, 1000), ('sheep', 28800, 400, 18, 6000), ('duck', 21600, 400, 22, 7500), ('cow', 28800, 700, 35, 18000), ('buffalo', 43200, 1400, 70, 45000) $$;

create or replace function farm.rooms() returns table (k text, room integer[]) language sql immutable set search_path = ''
as $$ values ('hen', array[1000, 2000, 3000]), ('sheep', array[5000, 10000, 15000]), ('duck', array[8000, 16000, 24000]), ('cow', array[15000, 30000, 45000]), ('buffalo', array[35000, 70000, 105000]) $$;

-- ของทองที่เป็นไปได้จากจำนวนที่เก็บ (หัวใจเต็ม 15% เผื่อโชคดีมาก) ตรงกับ shineMax ใน dist/ledger.mjs
create function farm.lucky(made numeric) returns numeric language sql immutable set search_path = ''
as $$ select least(made, ceil(made * 0.15 + 4 * sqrt(greatest(made, 0) * 0.13) + 3)) $$;

-- เงินจากขายลูกที่เกิดในคอก ได้มากสุดต่อวันของเลเวลนั้น (ชนิดละตัว ตัวละ 1 ใน 4 ของราคา)
create function farm.bred(lv integer) returns numeric language sql immutable set search_path = ''
as $$ select coalesce(sum(q.cost), 0) / 4.0 from farm.herd() q join (values ('hen', 8), ('sheep', 13), ('duck', 17), ('cow', 22), ('buffalo', 26)) v(k, lv) on v.k = q.k where v.lv <= bred.lv $$;

-- นับสัตว์ในคอกจากเซฟ n = ทั้งหมด born = เกิดในคอก
create function farm.flock(s jsonb, k text) returns table (n integer, born integer) language sql immutable set search_path = ''
as $$ select (select least(jsonb_array_length(case when jsonb_typeof(s->'barn'->k) = 'array' then s->'barn'->k else '[]' end), 6)),
  (select count(*)::int from jsonb_array_elements(case when jsonb_typeof(s->'ranch'->k) = 'array' then s->'ranch'->k else '[]' end) with ordinality z(p, i) where i <= 6 and p->'born' = 'true') $$;

-- เกมก่อน 0.19 ไม่รู้จักควาย ตัดออกจากเซฟ แต่พก meadow.buf ซึ่งเป็นสำเนาไว้ให้ เติมกลับก่อนตรวจ คนที่เปิดสองรุ่นสลับกันจะได้ไม่ติดธง (ตรงกับ whole ใน dist/save.mjs)
create function farm.whole(s jsonb) returns jsonb language sql immutable set search_path = ''
as $$ select case when jsonb_typeof(s->'meadow'->'buf') is distinct from 'object' or coalesce(s->'barn', '{}') ? 'buffalo' or coalesce(s->'goods', '{}') ? 'buffalo' or coalesce(s->'made', '{}') ? 'buffalo'
    or coalesce(s->'ranch', '{}') ? 'buffalo' or coalesce(s->'ranch'->'size', '{}') ? 'buffalo' then s
  else s || jsonb_strip_nulls(jsonb_build_object('barn', coalesce(s->'barn', '{}') || jsonb_build_object('buffalo', s->'meadow'->'buf'->'barn'), 'goods', coalesce(s->'goods', '{}') || jsonb_build_object('buffalo', s->'meadow'->'buf'->'goods'),
    'made', coalesce(s->'made', '{}') || jsonb_build_object('buffalo', s->'meadow'->'buf'->'made'),
    'ranch', coalesce(s->'ranch', '{}') || jsonb_build_object('buffalo', s->'meadow'->'buf'->'ranch', 'size', coalesce(s->'ranch'->'size', '{}') || jsonb_build_object('buffalo', s->'meadow'->'buf'->'size')))) end $$;

create or replace function farm.digest(save text) returns jsonb language plpgsql immutable set search_path = ''
as $$
declare s jsonb := farm.whole(convert_from(decode(split_part(save, '.', 3), 'base64'), 'UTF8')::jsonb);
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
  if (d->>'work')::numeric > (b->>'plots')::numeric * (secs * 5.75 + 57600) then return 'veg'; end if;
  -- สัตว์ในคอกให้ของตามเวลาจริง ชนิดละ 3 ตัว บวกที่ขยายคอก ไม่มีอะไรเร่งได้ (เผื่อ 2 ชั่วโมงเหมือนนาฬิกา และรอบที่ค้างอยู่ก่อนแล้ว)
  if exists (select 1 from farm.herd() q where (coalesce((b->'herd'->>q.k)::numeric, 0) - coalesce((a->'herd'->>q.k)::numeric, 0)) * q.secs > (3 + coalesce((b->'room'->>q.k)::numeric, 0)) * (suspect.secs + 7200 + q.secs)) then return 'herd'; end if;
  -- ตั้งแต่ 0.19 จดจำนวนตัวมากสุดที่เซิร์ฟเวอร์เห็นในช่วงที่เทียบ (peak) ของต้องมาจากสัตว์ที่มีจริง เผื่อให้ 1 ตัว และลูกเกิดได้ไม่เกินชนิดละตัวต่อวัน
  if a ? 'heads' and b ? 'peak' and exists (select 1 from farm.herd() q where (coalesce((b->'herd'->>q.k)::numeric, 0) - coalesce((a->'herd'->>q.k)::numeric, 0)) * q.secs > (1 + greatest((a->'heads'->>q.k)::numeric, (b->'peak'->>q.k)::numeric)) * (suspect.secs + 7200 + q.secs)
    or (b->'calves'->>q.k)::numeric - (a->'calves'->>q.k)::numeric > suspect.secs / 86400 + 2) then return 'herd'; end if;
  -- เงินต่อผัก: ออเดอร์ 1.4 x ชุดกับสัตว์เลี้ยง 1.45 + ดิน 0.2 = ไม่เกิน 2.4 เท่าของราคาขาย
  if (d->>'earned')::numeric > 2.4 * (greatest((d->>'veg')::numeric + (a->>'bag')::numeric, 0) + greatest(coalesce((b->>'shine')::numeric, 0) - coalesce((a->>'shine')::numeric, 0), 0) + 2 * coalesce((a->>'gold')::numeric, 0)) + 10 * n + 2000 then return 'earned'; end if;
  -- เพดานรวมต่อเวลาจริง ใช้กับทุกที่มาของเงิน 24 แปลงได้ไม่เกิน 575,000 ต่อวัน แปลงน้อยเพดานต่ำลงตามส่วน
  if (d->>'earned')::numeric > 575000 * greatest((b->>'plots')::numeric, 6) / 24 * (secs / 86400 + 1) + 3 * (greatest((a->>'bag')::numeric, 0) + 2 * coalesce((a->>'gold')::numeric, 0)) then return 'fast'; end if;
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
  if (b->>'work')::numeric > 24 * (secs * 5.75 + 57600) then return 'veg'; end if;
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

create or replace function public.farm_visit(pub uuid) returns json
language plpgsql stable security definer set search_path = ''
as $$
declare f public.farms; s jsonb;
begin
  select * into f from public.farms x where x.pub = farm_visit.pub and x.title is not null and x.name is not null;
  if not found then return null; end if;
  s := farm.whole(convert_from(decode(split_part(f.save, '.', 3), 'base64'), 'UTF8')::jsonb);
  return json_build_object('title', f.title, 'age', floor(extract(epoch from now() - f.updated_at)),
    'level', least(farm.num(s->'level'), 999), 'house', farm.num(s->'house'), 'harvest', farm.num(s->'total'->'harvest'), 'orders', farm.num(s->'total'->'orders'),
    'on', (select json_object_agg(k, farm.num(s->'on'->k)) from unnest(array['hat', 'shirt', 'shoes', 'pet', 'neck']) k),
    'home', json_build_object('up', least(farm.num(s->'home'->'up'), 2), 'roof', farm.num(s->'home'->'roof'), 'suit', farm.num(s->'home'->'suit'), 'own', (select coalesce(json_object_agg(q.k, farm.num(s->'home'->'own'->q.k)), '{}') from farm.homes() q where s->'home'->'own' ? q.k)),
    'barn', (select json_object_agg(q.k, (select json_agg(json_build_object('fed', p->'fed' = 'true', 'done', farm.num(p->'done')) order by i) from jsonb_array_elements(s->'barn'->q.k) with ordinality z(p, i) where i <= 6)) from farm.herd() q where jsonb_typeof(s->'barn'->q.k) = 'array'),
    'ranch', (select json_build_object('size', json_object_agg(q.k, 3)) from farm.herd() q)::jsonb || (select coalesce(jsonb_object_agg(q.k, (select jsonb_agg(jsonb_build_object('sick', p->'sick' = 'true', 'baby', farm.num(p->'baby')) order by i) from jsonb_array_elements(s->'ranch'->q.k) with ordinality z(p, i) where i <= 6)), '{}') from farm.herd() q where jsonb_typeof(s->'ranch'->q.k) = 'array'),
    'pals', (select json_object_agg(q.k, (select json_agg(json_build_object('c', least(farm.num(p->'c'), 2)) order by i) from jsonb_array_elements(s->'meadow'->'pals'->q.k) with ordinality z(p, i) where i <= 6)) from farm.herd() q where jsonb_typeof(s->'meadow'->'pals'->q.k) = 'array'), -- สีเท่านั้น ไม่ส่งชื่อที่คนเล่นตั้ง
    'plots', (select json_agg(json_build_object('lv', farm.num(p->'lv'), 'k', left(p->>'k', 10), 'done', farm.num(p->'done'), 'wet', p->'wet' = 'true') order by i)
      from jsonb_array_elements(s->'plots') with ordinality q(p, i) where i <= 24));
exception when others then return null;
end $$;

create or replace function farm.score() returns trigger language plpgsql set search_path = ''
as $$
declare cur jsonb; why text; wk date := farm.this_week(); extra numeric;
begin
  cur := farm.digest(new.save);
  if new.flag = 'read' or new.week is distinct from wk then new.flag := null; end if;
  if new.base is null or (new.base->>'seed') is distinct from (cur->>'seed') then
    new.base := cur; new.base_at := now(); new.week := wk; new.week_from := (cur->>'earned')::numeric::bigint; new.score := 0; why := farm.sane(cur, extract(epoch from now() - timestamptz '2026-12-24 00:00+00')); if why is not null then new.flag := why; end if; -- ฟาร์มใหม่หรือเปลี่ยนไปใช้อีกฟาร์ม เริ่มนับใหม่
  else
    if new.week is distinct from wk then -- เริ่มนับและเริ่มเทียบใหม่ทุกสัปดาห์
      new.week := wk; new.week_from := (new.stats->>'earned')::numeric::bigint; new.base := new.stats; new.base_at := old.updated_at;
    end if;
    cur := cur || jsonb_build_object('peak', (select jsonb_object_agg(q.k, greatest((cur->'heads'->>q.k)::numeric, case when new.base_at is not distinct from old.base_at then (old.stats->'peak'->>q.k)::numeric end)) from farm.herd() q)); -- เปลี่ยนจุดเทียบเมื่อไร เริ่มนับใหม่
    select coalesce(sum(case when w.sender = new.id then w.gain else w.fine end), 0) into extra from farm.pranks w where new.id in (w.sender, w.target) and w.at > new.base_at - interval '3 days';
    why := farm.suspect(new.base, cur || jsonb_build_object('coins', (cur->>'coins')::numeric - extra), extract(epoch from now() - new.base_at));
    why := coalesce(why, farm.sane(cur, extract(epoch from now() - timestamptz '2026-12-24 00:00+00')));
    if why is not null then new.flag := why; end if;
    if why is not null or (not (new.base->>'hasrun')::boolean and (cur->>'hasrun')::boolean) then new.base := cur; new.base_at := now(); end if; -- hasrun: เซฟรุ่นเก่าเพิ่งเริ่มนับเวลาเล่น
    new.score := greatest((cur->>'earned')::numeric::bigint - new.week_from, 0);
  end if;
  new.stats := cur;
  return new;
exception when others then -- ตรวจไม่ได้ต้องไม่ทำให้เซฟหาย เก็บเซฟไว้แต่ไม่ให้คะแนน
  new.flag := coalesce(new.flag, 'read'); -- ห้ามทับธงเดิม ไม่งั้นส่งเซฟเพี้ยนแล้วล้างธงได้
  return new;
end $$;

-- สัตว์ 30 ตัวตั้งชื่อครบบวกแมลงเต็มไร่ ทำให้เซฟยาวเกิน 16,000 ตัว ขยายเพดานเป็น 24,000
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.farms'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%16000%' loop execute format('alter table public.farms drop constraint %I', c); end loop;
end $$;
alter table public.farms add constraint farms_save_len check (length(save) between 10 and 24000);
create or replace function public.farm_put(code text, save text, ver integer) returns json
language plpgsql security definer set search_path = ''
as $$
declare
  key bytea := sha256(convert_to(code, 'UTF8'));
  cur public.farms;
begin
  if code is null or save is null or ver is null
     or code !~ '^[A-Z2-9]{25}$' or save !~ '^VF2\.' or length(save) > 24000 then
    raise exception 'bad request' using errcode = '22023';
  end if;
  update public.farms f set save = farm_put.save, ver = f.ver + 1, updated_at = now()
    where f.id = key and f.ver = farm_put.ver returning * into cur;
  if found then return json_build_object('ok', true, 'ver', cur.ver); end if;
  select * into cur from public.farms f where f.id = key;
  if found then return json_build_object('ok', false, 'ver', cur.ver, 'save', cur.save, 'at', cur.updated_at); end if;
  if not farm.may_open() then raise exception 'too many new farms' using errcode = '53400'; end if;
  insert into public.farms (id, save) values (key, farm_put.save) on conflict do nothing returning * into cur;
  if not found then return json_build_object('ok', false, 'ver', 0); end if;
  return json_build_object('ok', true, 'ver', cur.ver);
end;
$$;

revoke all on all functions in schema farm from public, anon, authenticated;
