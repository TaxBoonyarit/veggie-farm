-- บ้านขั้น 5-6 ของแต่งบ้าน ชุดแฟชั่น (เก็บใน home ของเซฟ) และลีกตามขนาดไร่
-- ราคาต้องตรงกับ HOME และ HOUSES ใน dist/data.mjs (tests/board.test.mjs ตรวจให้)
create function farm.homes() returns table (k text, cost integer) language sql immutable set search_path = ''
as $$ values ('fence', 3000), ('bed', 5000), ('scare', 8000), ('lamp', 15000), ('pond', 30000), ('roof1', 4000), ('roof2', 4000), ('roof3', 50000), ('suit1', 15000), ('suit2', 30000), ('suit3', 60000) $$;

-- เงินที่จ่ายไปกับบ้านขั้น 5-6 และของแต่ง
create function farm.home_cost(s jsonb) returns numeric language sql immutable set search_path = ''
as $$ select (array[0, 150000, 550000])[least(farm.num(s->'home'->'up'), 2)::int + 1] + coalesce((select sum(q.cost) from farm.homes() q where s->'home'->'own' ? q.k), 0) $$;

-- ลีกจากจำนวนแปลงตอนต้นสัปดาห์: 0 เล็ก 1 กลาง 2 ใหญ่
create function farm.league(base jsonb) returns integer language sql immutable set search_path = ''
as $$ select case when farm.num(base->'plots') <= 12 then 0 when farm.num(base->'plots') <= 20 then 1 else 2 end $$;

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
      + farm.stock(s) + farm.home_cost(s),
    'free', case when farm.num(s->'home'->'up') >= 2 then 2 else 1 end,
    'stock', farm.stock(s), 'bred', farm.num(s->'ranch'->'sold'), 'room', (select jsonb_object_agg(q.k, least(farm.num(s->'ranch'->'size'->q.k), 3)) from farm.herd() q),
    'work', sum(farm.num(s->'grown'->c.k) * c.secs), 'veg', sum(farm.num(s->'grown'->c.k) * c.sell) + (select veg from h), 'vegxp', sum(farm.num(s->'grown'->c.k) * c.xp) + (select xp from h),
    'bag', sum(farm.num(s->'basket'->c.k) * c.sell) + (select bag from h), 'bagxp', sum(farm.num(s->'basket'->c.k) * c.xp) + (select bagxp from h)) from farm.crops() c);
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
  -- เหรียญที่มีกับของที่ซื้อไปแล้ว รวมกันต้องไม่เกินที่หาได้ (สุ่มหักสุทธิครั้งละ 60 เพราะของซ้ำได้เงินคืน คฤหาสน์สุ่มฟรีวันละ 2 ครั้ง)
  if (b->>'coins')::numeric + (b->>'build')::numeric + 60 * greatest((b->>'draws')::numeric - d * coalesce((b->>'free')::int, 1), 0)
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
    'home', json_build_object('up', least(farm.num(s->'home'->'up'), 2), 'roof', farm.num(s->'home'->'roof'), 'suit', farm.num(s->'home'->'suit'), 'own', (select coalesce(json_object_agg(q.k, farm.num(s->'home'->'own'->q.k)), '{}') from farm.homes() q where s->'home'->'own' ? q.k)),
    'barn', (select json_object_agg(q.k, (select json_agg(json_build_object('fed', p->'fed' = 'true', 'done', farm.num(p->'done')) order by i) from jsonb_array_elements(s->'barn'->q.k) with ordinality z(p, i) where i <= 6)) from farm.herd() q where jsonb_typeof(s->'barn'->q.k) = 'array'),
    'ranch', (select json_build_object('size', json_object_agg(q.k, 3)) from farm.herd() q)::jsonb || (select coalesce(jsonb_object_agg(q.k, (select jsonb_agg(jsonb_build_object('sick', p->'sick' = 'true', 'baby', farm.num(p->'baby')) order by i) from jsonb_array_elements(s->'ranch'->q.k) with ordinality z(p, i) where i <= 6)), '{}') from farm.herd() q where jsonb_typeof(s->'ranch'->q.k) = 'array'),
    'plots', (select json_agg(json_build_object('lv', farm.num(p->'lv'), 'k', left(p->>'k', 10), 'done', farm.num(p->'done'), 'wet', p->'wet' = 'true') order by i)
      from jsonb_array_elements(s->'plots') with ordinality q(p, i) where i <= 24));
exception when others then return null;
end $$;

create or replace function farm.outfit(save text) returns jsonb language plpgsql immutable set search_path = ''
as $$
declare s jsonb := convert_from(decode(split_part(save, '.', 3), 'base64'), 'UTF8')::jsonb; w integer := least(farm.num(s->'home'->'suit'), 3);
begin
  return (select jsonb_object_agg(k, least(farm.num(s->'on'->k), 10)) from unnest(array['hat', 'shirt', 'shoes', 'pet', 'neck']) k)
    || jsonb_build_object('suit', case when s->'home'->'own' ? ('suit' || w) then w else 0 end);
exception when others then return null;
end $$;

create or replace function public.farm_board(code text) returns json
language sql stable security definer set search_path = ''
as $$
  with wk as (select farm.this_week() w),
  board as (select f.id, f.name, f.title, f.pub, f.score, f.medals, f.save, (f.stats->>'level')::int lv, farm.league(f.base) lg from public.farms f, wk where f.week = wk.w and f.name is not null and f.flag is null and f.score > 0),
  me as (select f.* from public.farms f where code ~ '^[A-Z2-9]{25}$' and f.id = sha256(convert_to(code, 'UTF8'))),
  ranked as (select b.*, row_number() over (order by b.score desc, b.id) n, row_number() over (partition by b.lg order by b.score desc, b.id) m from board b),
  top as (select t.lg, t.n, t.m, json_build_object('name', t.name, 'title', t.title, 'pub', t.pub, 'score', t.score, 'lv', t.lv, 'medals', t.medals, 'me', t.id = (select id from me),
    'on', case when (t.n <= 3 or t.m <= 3) and t.title is not null then farm.outfit(t.save) end) j from ranked t where t.n <= 20 or t.m <= 10), -- โชว์ชุดเฉพาะคนที่ตั้งชื่อเอง ซึ่งรับรู้แล้วว่าคนอื่นเห็นฟาร์ม
  past as (select st.id, st.score from wk, farm.standing(wk.w - 7) st join public.farms f on f.id = st.id where f.name is not null),
  mine as (select me.*, case when me.week = wk.w then me.score else 0 end now, me.week = wk.w and me.flag is not null bad, farm.league(me.base) lg from me, wk)
  select json_build_object(
    'ends', ((select w from wk) + 7)::timestamp at time zone 'Asia/Bangkok',
    'left', floor(extract(epoch from (((select w from wk) + 7)::timestamp at time zone 'Asia/Bangkok') - now())),
    'count', (select count(*) from board),
    'top', coalesce((select json_agg(t.j order by t.n) from top t where t.n <= 20), '[]'),
    'lgs', (select json_agg(json_build_object('count', (select count(*) from board b where b.lg = g), 'rank', (select 1 + (select count(*) from board b where b.lg = g and b.score > x.now) from mine x),
      'top', coalesce((select json_agg(t.j order by t.m) from top t where t.lg = g and t.m <= 10), '[]')) order by g) from generate_series(0, 2) g),
    'me', (select json_build_object('name', x.name, 'title', x.title, 'medals', x.medals, 'score', x.now, 'flag', x.bad, 'lg', x.lg,
      'rank', (select 1 + count(*) from board b where b.score > x.now)) from mine x),
    'past', (select json_build_object('count', count(*), 'mine', (select 1 + count(*) from past p, past m where m.id = (select id from me) and p.score > m.score having exists (select 1 from past where id = (select id from me))),
      'champ', (select json_build_object('name', f.name, 'title', f.title, 'score', p.score) from past p join public.farms f on f.id = p.id order by p.score desc, p.id limit 1)) from past));
$$;

revoke all on all functions in schema farm from public, anon, authenticated;
