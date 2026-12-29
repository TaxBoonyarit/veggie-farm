-- คอกสัตว์ และปิดช่องโกงรอบใหญ่
-- เวลา ราคา และ XP ของสัตว์ต้องตรงกับ ANIMALS ใน dist/data.mjs (tests/board.test.mjs ตรวจให้)
create function farm.herd() returns table (k text, secs integer, sell integer, xp integer, cost integer) language sql immutable set search_path = ''
as $$ values ('hen', 14400, 100, 6, 1000), ('duck', 21600, 180, 10, 2500), ('sheep', 28800, 400, 18, 6000), ('cow', 28800, 700, 35, 18000) $$;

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
      + (select coalesce(sum(q.cost * least(jsonb_array_length(case when jsonb_typeof(s->'barn'->q.k) = 'array' then s->'barn'->q.k else '[]' end), 3)), 0) from farm.herd() q),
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
  -- สัตว์ในคอกให้ของตามเวลาจริง ชนิดละ 3 ตัว ไม่มีอะไรเร่งได้ (เผื่อ 2 ชั่วโมงเหมือนนาฬิกา และรอบที่ค้างอยู่ก่อนแล้ว)
  if exists (select 1 from farm.herd() q where (coalesce((b->'herd'->>q.k)::numeric, 0) - coalesce((a->'herd'->>q.k)::numeric, 0)) * q.secs > 3 * (suspect.secs + 7200 + q.secs)) then return 'herd'; end if;
  -- เงินต่อผัก: ออเดอร์ 1.4 x ชุดกับสัตว์เลี้ยง 1.45 + ดิน 0.2 = ไม่เกิน 2.4 เท่าของราคาขาย
  if (d->>'earned')::numeric > 2.4 * greatest((d->>'veg')::numeric + (a->>'bag')::numeric, 0) + 10 * n + 2000 then return 'earned'; end if;
  -- เพดานรวมต่อเวลาจริง ใช้กับทุกที่มาของเงิน 24 แปลงได้ไม่เกิน 500,000 ต่อวัน แปลงน้อยเพดานต่ำลงตามส่วน
  if (d->>'earned')::numeric > 500000 * greatest((b->>'plots')::numeric, 6) / 24 * (secs / 86400 + 1) then return 'fast'; end if;
  -- เหรียญที่ไม่ได้มาจากผัก: เลเวลอัป และเงินคืนจากของซ้ำ
  g := case when lb > la then 20 * (lb - la) + 7.5 * (lb::numeric * (lb + 1) - la::numeric * (la + 1)) else 0 end;
  if (d->>'coins')::numeric > greatest((d->>'earned')::numeric, 0) + g + 120 * greatest((d->>'draws')::numeric, 0) + 3000 then return 'coins'; end if;
  if lb > la then
    select sum(round(12 * power(l::numeric, 1.7))) into g from generate_series(la, lb - 1) l;
    if g + (b->>'xp')::numeric - (a->>'xp')::numeric > 1.55 * greatest((d->>'vegxp')::numeric + (a->>'bagxp')::numeric, 0) + 10 * n + 300 then return 'level'; end if;
  end if;
  if (d->>'own')::numeric > greatest((d->>'draws')::numeric, 0) + 1 then return 'own'; end if;
  return null;
end $$;

-- เซฟทั้งก้อนต้องอธิบายตัวเองได้ ไม่ใช่แค่ส่วนที่เพิ่ม: ใช้กับเซฟแรกด้วย กันคนเริ่มจากเซฟปลอมแล้วค่อยเล่นต่อ
-- secs = วินาทีตั้งแต่เปิดเกมครั้งแรก (24 ธ.ค. 2026) เกณฑ์หลวมกว่า dist/ledger.mjs ซึ่งแก้เซฟของคนเล่นปกติให้ลงตัวก่อนส่งอยู่แล้ว
create function farm.sane(b jsonb, secs numeric) returns text language plpgsql immutable set search_path = ''
as $$
declare n numeric := least((b->>'orders')::numeric, (b->>'veg')::numeric / 9); lv integer := (b->>'level')::int; g numeric; d numeric := ceil(secs / 86400) + 2;
begin
  if (b->>'work')::numeric > 24 * (secs * 5 + 57600) then return 'veg'; end if;
  if exists (select 1 from farm.herd() q where coalesce((b->'herd'->>q.k)::numeric, 0) * q.secs > 3 * (sane.secs + 43200 + q.secs)) then return 'herd'; end if;
  if (b->>'bag')::numeric > (b->>'veg')::numeric then return 'bag'; end if; -- ของในตะกร้าต้องเคยเก็บมาก่อน
  if (b->>'earned')::numeric > 2.4 * (b->>'veg')::numeric + 10 * n + 2000 then return 'earned'; end if;
  if (b->>'pulls')::numeric > (b->>'draws')::numeric + 3 then return 'own'; end if;
  select coalesce(sum(round(12 * power(l::numeric, 1.7))), 0) into g from generate_series(1, lv - 1) l;
  if g + (b->>'xp')::numeric > 1.55 * (b->>'vegxp')::numeric + 10 * n + 300 then return 'level'; end if;
  -- เหรียญที่มีกับของที่ซื้อไปแล้ว รวมกันต้องไม่เกินที่หาได้ (สุ่มหักสุทธิครั้งละ 60 เพราะของซ้ำได้เงินคืน)
  if (b->>'coins')::numeric + (b->>'build')::numeric + 60 * greatest((b->>'draws')::numeric - d, 0)
    > (b->>'earned')::numeric + 20 * lv + 7.5 * lv * (lv + 1) + least((b->>'loot')::numeric, d * 15000) + 1000 * least(floor((b->>'draws')::numeric / 40), 200) + 3000 then return 'coins'; end if;
  return null;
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
    'barn', (select json_object_agg(q.k, (select json_agg(json_build_object('fed', p->'fed' = 'true', 'done', farm.num(p->'done')) order by i) from jsonb_array_elements(s->'barn'->q.k) with ordinality z(p, i) where i <= 3)) from farm.herd() q where jsonb_typeof(s->'barn'->q.k) = 'array'),
    'plots', (select json_agg(json_build_object('lv', farm.num(p->'lv'), 'k', left(p->>'k', 10), 'done', farm.num(p->'done'), 'wet', p->'wet' = 'true') order by i)
      from jsonb_array_elements(s->'plots') with ordinality q(p, i) where i <= 24));
exception when others then return null;
end $$;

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
  -- กันบัญชีปลอม: ทั้งสองฟาร์มต้องอายุ 1 วันขึ้นไป คนทำต้องไม่ติดธงโกง และต้องมีเงินพอจ่ายค่าปรับ
  if f.created_at > now() - interval '1 day' then return json_build_object('r', 'baby'); end if;
  if me.created_at > now() - interval '1 day' then return json_build_object('r', 'new'); end if;
  if me.flag is not null then return json_build_object('r', 'flag'); end if;
  if coalesce((me.stats->>'coins')::numeric, 0) < (select x.fine from farm.fines() x where x.kind = farm_act.kind) then return json_build_object('r', 'poor', 'need', (select x.fine from farm.fines() x where x.kind = farm_act.kind)); end if;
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
    st := 'caught'; 
    select x.fine into pay from farm.fines() x where x.kind = farm_act.kind;
  elsif random() * 100 < (his->>'guard')::int and (pet = 0 or (his->>'guard')::int >= 100 or random() * 100 >= t.slip[pet]) then st := 'block';
  elsif farm_act.kind = 'steal' then
    if random() * 100 < (mine->>'steal')::int then crop := loot.k; cnt := least(least(ceil(loot.have / 5), d.take) + t.extra[pet], loot.have)::int; won := cnt * loot.sell; else st := 'miss'; end if;
  end if;
  insert into farm.pranks (day, sender, target, kind, state, fine, veg, n, gain) values (today, me.id, f.id, farm_act.kind, st, pay, crop, cnt, won);
  delete from farm.pranks w where w.day < today - 10;
  return json_build_object('r', case st when 'hit' then 'ok' else st end, 'left', q.sends - used - 1, 'fine', pay, 'veg', crop, 'n', cnt, 'gain', won);
end $$;

-- เปิดฟาร์มใหม่: นับแยกตามเครือข่าย คนเดียวยิงรัว ๆ แล้วคนอื่นยังเปิดฟาร์มได้
-- ที่อยู่เครือข่ายเก็บเป็นค่าแฮชผสมเกลือ ลบทิ้งใน 1 วัน ถ้าอ่านหัวข้อความไม่ได้ใช้เพดานรวมแบบเดิม
create table farm.salt (v uuid not null default gen_random_uuid());
insert into farm.salt default values;
create table farm.births (at timestamptz not null default now(), who bytea);
create index births_at on farm.births (at);
alter table farm.salt enable row level security;
alter table farm.births enable row level security;
revoke all on farm.salt, farm.births from public, anon, authenticated;
create function farm.may_open() returns boolean language plpgsql set search_path = ''
as $$
declare ip text; w bytea;
begin
  begin ip := nullif(current_setting('request.headers', true), '')::json->>'cf-connecting-ip'; exception when others then ip := null; end; -- หัวนี้ Cloudflare ใส่เอง คนเรียกปลอมไม่ได้
  if ip is not null then w := sha256(convert_to((select s.v from farm.salt s limit 1) || ip, 'UTF8')); end if;
  delete from farm.births b where b.at < now() - interval '1 day';
  if w is null then if (select count(*) from farm.births b where b.who is null and b.at > now() - interval '1 hour') >= 200 then return false; end if;
  elsif (select count(*) from farm.births b where b.who = w and b.at > now() - interval '1 hour') >= 30 or (select count(*) from farm.births b where b.at > now() - interval '1 hour') >= 2000 then return false; end if;
  if (select count(*) from public.farms) >= 20000 then return false; end if;
  insert into farm.births (who) values (w);
  return true;
end $$;

create or replace function public.farm_put(code text, save text, ver integer) returns json
language plpgsql security definer set search_path = ''
as $$
declare
  key bytea := sha256(convert_to(code, 'UTF8'));
  cur public.farms;
begin
  if code is null or save is null or ver is null
     or code !~ '^[A-Z2-9]{25}$' or save !~ '^VF2\.' or length(save) > 16000 then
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

-- ชื่อเลียนแบบ: ตัวที่หน้าตาเหมือนกันถือเป็นชื่อเดียวกัน (เเ = แ, นิคหิตกับอา = อำ, 0 = o, 1 I l = i) และตรวจคำหยาบหลังแปลงแล้ว
create function farm.title_key(t text) returns text language sql immutable set search_path = ''
as $$ select translate(regexp_replace(replace(replace(lower(replace(t, ' ', '')), 'เเ', 'แ'), 'ํา', 'ำ'), 'ํ([่-๋])า', '\1ำ', 'g'), '013457l๐๑๒๓๔๕๖๗๘๙', 'oieastioi23456789') $$;
drop index public.farms_title;
create unique index farms_title on public.farms (farm.title_key(title));

create or replace function farm.title_ok(t text) returns boolean language sql immutable set search_path = ''
as $$ select coalesce(
  length(t) between 2 and 20
  and t ~ '^[A-Za-z0-9ก-ฮะาำเ-ไๅๆฯ๐-๙ัิ-ฺ็-๎ ]+$'
  and t !~ '^[ัิ-ฺ็-๎ ]' and t !~ ' $' and t !~ '  ' and t !~ ' [ัิ-ฺ็-๎]' and t !~ '[A-Za-z0-9๐-๙][ัิ-ฺ็-๎]'
  and t !~ '[ัิ-ฺ็-๎]{3}'
  and replace(t, ' ', '') !~ '[0-9๐-๙]{6}'
  and lower(replace(t, ' ', '')) !~ '(ควย|เหี้ย|เหี่ย|เย็ด|สัส|ไอ้สัตว์|อีสัตว์|หี(?!บ)|แตด(?!ง)|เงี่ยน|กระหรี่|อีดอก|อีตัว|ร่าน(?!อ)|แม่ง|พ่อมึง|แม่มึง|ระยำ|จัญไร|ข่มขืน|โป๊(?!ะ)|ไอ้มืด|แอดมิน|admin|fuck|shit|bitch|cunt|nigg|faggot|porn|penis|vagina|whore|slut|rape|nazi|hitler)'
  and farm.title_key(t) !~ '(ควย|เหี้ย|เหี่ย|เย็ด|สัส|ไอ้สัตว์|อีสัตว์|หี(?!บ)|แตด(?!ง)|เงี่ยน|กระหรี่|อีดอก|อีตัว|ร่าน(?!อ)|แม่ง|พ่อมึง|แม่มึง|ระยำ|จัญไร|ข่มขืน|โป๊(?!ะ)|ไอ้มืด|แอดมิน|admin|fuck|shit|bitch|cunt|nigg|faggot|porn|penis|vagina|whore|slut|rape|nazi|hitler|มึง(?!่)|หำ|ผู้ดูแล|เจ้าของเกม|ทีมงาน|moderator|supabase|official)'
, false) $$;

-- เลิกใช้: เกมรุ่น 0.3-0.10 เรียก ตอนนี้ไม่มีหน้าไหนใช้แล้ว ปิดไว้ลดทางเข้า
revoke all on function public.farm_join(text, integer, integer, integer) from anon;
revoke all on function public.farm_prank(text, uuid, text) from anon;
revoke all on function public.farm_pranks(text) from anon;
revoke all on all functions in schema farm from public, anon, authenticated;
