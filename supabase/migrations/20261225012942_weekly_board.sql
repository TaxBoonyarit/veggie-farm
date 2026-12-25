-- อันดับประจำสัปดาห์: คะแนน = เงินที่ฟาร์มหาได้ตั้งแต่วันจันทร์ เซิร์ฟเวอร์คิดเองจากเซฟ และตรวจว่าเพิ่มเร็วเกินจริงไหม
-- เซฟที่น่าสงสัยยังเก็บให้ตามปกติ แค่ไม่ขึ้นอันดับจนถึงสัปดาห์หน้า
create schema farm;
revoke all on schema farm from public, anon, authenticated;

alter table public.farms
  add column name smallint[],      -- ชื่อจากรายการในเกม [คำหน้า, คำหลัง, เลข] ไม่มีข้อความอิสระ
  add column base jsonb,           -- ตัวเลขตั้งต้นที่ใช้เทียบ
  add column base_at timestamptz,
  add column stats jsonb,          -- ตัวเลขจากเซฟล่าสุด
  add column week date,
  add column week_from bigint,     -- เงินที่หาได้ก่อนเริ่มสัปดาห์
  add column score bigint not null default 0,
  add column flag text;            -- เหตุผลที่ไม่ขึ้นอันดับสัปดาห์นี้
create index farms_board on public.farms (week, score desc) where name is not null and flag is null;

create function farm.this_week() returns date language sql stable set search_path = ''
as $$ select date_trunc('week', now() at time zone 'Asia/Bangkok')::date $$;

-- ราคา เวลา และ XP ของผัก ต้องตรงกับ dist/data.mjs (tests/board.test.mjs ตรวจให้)
create function farm.crops() returns table (k text, secs integer, sell integer, xp integer) language sql immutable set search_path = ''
as $$ values ('bung', 30, 9, 1), ('kad', 60, 22, 3), ('chili', 300, 38, 6), ('tomato', 600, 58, 10), ('corn', 1800, 95, 18), ('pumpkin', 3600, 150, 28), ('eggplant', 14400, 280, 55), ('melon', 28800, 480, 90) $$;

create function farm.num(v jsonb) returns numeric language sql immutable set search_path = ''
as $$ select case when jsonb_typeof(v) = 'number' then floor(least(greatest(v::numeric, 0), 1e15)) else 0 end $$;

-- ย่อเซฟเป็นตัวเลขที่ใช้ตรวจ: ผักคิดเป็นเวลาแปลง (work) มูลค่า (veg) และ XP
create function farm.digest(save text) returns jsonb language plpgsql immutable set search_path = ''
as $$
declare s jsonb := convert_from(decode(split_part(save, '.', 3), 'base64'), 'UTF8')::jsonb;
begin
  return (select jsonb_build_object(
    'seed', farm.num(s->'seed'), 'run', farm.num(s->'run'), 'hasrun', s ? 'run', 'coins', farm.num(s->'coins'),
    'level', least(farm.num(s->'level'), 999), 'xp', farm.num(s->'xp'),
    'earned', farm.num(s->'total'->'earned'), 'orders', farm.num(s->'total'->'orders'), 'draws', farm.num(s->'total'->'draws'),
    'own', (select count(*) from jsonb_object_keys(coalesce(s->'own', '{}'))),
    'plots', least(jsonb_array_length(s->'plots'), 24),
    'work', sum(farm.num(s->'grown'->c.k) * c.secs), 'veg', sum(farm.num(s->'grown'->c.k) * c.sell), 'vegxp', sum(farm.num(s->'grown'->c.k) * c.xp),
    'bag', sum(farm.num(s->'basket'->c.k) * c.sell), 'bagxp', sum(farm.num(s->'basket'->c.k) * c.xp)) from farm.crops() c);
end $$;

-- คืนเหตุผลถ้าเพิ่มเร็วเกินที่กติกาให้ได้ เกณฑ์ตั้งหลวมไว้ก่อน เพราะจับคนเล่นปกติผิดแย่กว่าปล่อยคนโกงเล็กน้อย
create function farm.suspect(a jsonb, b jsonb, secs numeric) returns text language plpgsql immutable set search_path = ''
as $$
declare
  d jsonb := (select jsonb_object_agg(k, (b->>k)::numeric - (a->>k)::numeric) from unnest(array['run','coins','earned','orders','draws','own','work','veg','vegxp']) k);
  g numeric; la integer := (a->>'level')::int; lb integer := (b->>'level')::int;
begin
  -- เวลาในเกมเดินเร็วกว่าเวลาเซิร์ฟเวอร์ (เผื่อ 2 ชั่วโมง)
  if (a->>'hasrun')::boolean and (d->>'run')::numeric > secs + 7200 then return 'time'; end if;
  -- ผักโตเร็วสุด 1.6 เท่า ใส่ปุ๋ยทุกแปลง 2 เท่า โชคดีเฉลี่ย 1.4 เท่า = ไม่เกิน 5 เท่าของเวลาแปลง
  if (d->>'work')::numeric > (b->>'plots')::numeric * (secs * 5 + 57600) then return 'veg'; end if;
  -- เงินต่อผัก: ออเดอร์ 1.4 x ชุดกับสัตว์เลี้ยง 1.45 + ดิน 0.2 = ไม่เกิน 2.4 เท่าของราคาขาย
  if (d->>'earned')::numeric > 2.4 * greatest((d->>'veg')::numeric + (a->>'bag')::numeric, 0) + 10 * greatest((d->>'orders')::numeric, 0) + 2000 then return 'earned'; end if;
  -- เหรียญที่ไม่ได้มาจากผัก: เลเวลอัป และเงินคืนจากของซ้ำ
  g := case when lb > la then 20 * (lb - la) + 7.5 * (lb::numeric * (lb + 1) - la::numeric * (la + 1)) else 0 end;
  if (d->>'coins')::numeric > greatest((d->>'earned')::numeric, 0) + g + 120 * greatest((d->>'draws')::numeric, 0) + 3000 then return 'coins'; end if;
  if lb > la then
    select sum(round(12 * power(l::numeric, 1.7))) into g from generate_series(la, lb - 1) l;
    if g + (b->>'xp')::numeric - (a->>'xp')::numeric > 1.55 * greatest((d->>'vegxp')::numeric + (a->>'bagxp')::numeric, 0) + 10 * greatest((d->>'orders')::numeric, 0) + 300 then return 'level'; end if;
  end if;
  if (d->>'own')::numeric > greatest((d->>'draws')::numeric, 0) + 1 then return 'own'; end if;
  return null;
end $$;

create function farm.score() returns trigger language plpgsql set search_path = ''
as $$
declare cur jsonb; why text; wk date := farm.this_week();
begin
  cur := farm.digest(new.save);
  if new.flag = 'read' or new.week is distinct from wk then new.flag := null; end if;
  if new.base is null or (new.base->>'seed') is distinct from (cur->>'seed') then
    new.base := cur; new.base_at := now(); new.week := wk; new.week_from := (cur->>'earned')::numeric::bigint; new.score := 0; -- ฟาร์มใหม่หรือเปลี่ยนไปใช้อีกฟาร์ม เริ่มนับใหม่
  else
    if new.week is distinct from wk then -- เริ่มนับและเริ่มเทียบใหม่ทุกสัปดาห์
      new.week := wk; new.week_from := (new.stats->>'earned')::numeric::bigint; new.base := new.stats; new.base_at := old.updated_at;
    end if;
    why := farm.suspect(new.base, cur, extract(epoch from now() - new.base_at));
    if why is not null then new.flag := why; end if;
    if why is not null or (not (new.base->>'hasrun')::boolean and (cur->>'hasrun')::boolean) then new.base := cur; new.base_at := now(); end if; -- hasrun: เซฟรุ่นเก่าเพิ่งเริ่มนับเวลาเล่น
    new.score := greatest((cur->>'earned')::numeric::bigint - new.week_from, 0);
  end if;
  new.stats := cur;
  return new;
exception when others then -- ตรวจไม่ได้ต้องไม่ทำให้เซฟหาย เก็บเซฟไว้แต่ไม่ให้คะแนน
  new.flag := 'read';
  return new;
end $$;
create trigger farms_score before insert or update of save on public.farms for each row execute function farm.score();

-- เข้าร่วมหรือเปลี่ยนชื่อ (a, b, c = ลำดับคำในเกมกับเลข) ส่ง null เพื่อออกจากอันดับ
create function public.farm_join(code text, a integer, b integer, c integer) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if code is null or code !~ '^[A-Z2-9]{25}$' or (a is not null and not coalesce(a between 0 and 19 and b between 0 and 19 and c between 10 and 999, false)) then
    raise exception 'bad request' using errcode = '22023';
  end if;
  update public.farms f set name = case when a is not null then array[a, b, c]::smallint[] end where f.id = sha256(convert_to(code, 'UTF8'));
  return found;
end $$;

-- 20 อันดับแรกของสัปดาห์ และอันดับของฟาร์มที่ถาม ไม่คืนรหัสหรือแฮชของใคร
create function public.farm_board(code text) returns json
language sql stable security definer set search_path = ''
as $$
  with wk as (select farm.this_week() w),
  board as (select f.id, f.name, f.score, (f.stats->>'level')::int lv from public.farms f, wk where f.week = wk.w and f.name is not null and f.flag is null and f.score > 0),
  me as (select f.* from public.farms f where code ~ '^[A-Z2-9]{25}$' and f.id = sha256(convert_to(code, 'UTF8')))
  select json_build_object(
    'ends', ((select w from wk) + 7)::timestamp at time zone 'Asia/Bangkok',
    'count', (select count(*) from board),
    'top', coalesce((select json_agg(json_build_object('name', t.name, 'score', t.score, 'lv', t.lv, 'me', t.id = (select id from me)) order by t.score desc, t.id) from (select * from board order by score desc, id limit 20) t), '[]'),
    'me', (select json_build_object('name', me.name, 'score', case when me.week = wk.w then me.score else 0 end, 'flag', me.week = wk.w and me.flag is not null,
      'rank', (select 1 + count(*) from board where board.score > me.score)) from me, wk));
$$;

revoke all on all functions in schema farm from public, anon, authenticated;
revoke all on function public.farm_join(text, integer, integer, integer) from public, authenticated;
revoke all on function public.farm_board(text) from public, authenticated;
grant execute on function public.farm_join(text, integer, integer, integer) to anon;
grant execute on function public.farm_board(text) to anon;
