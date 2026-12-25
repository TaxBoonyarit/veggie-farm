-- ตั้งชื่อฟาร์มเอง และเข้าไปดูฟาร์มของคนที่อยู่บนอันดับ
-- ดูได้เฉพาะฟาร์มที่ตั้งชื่อเอง เพราะหน้าตั้งชื่อบอกไว้ว่าคนอื่นเข้ามาดูได้ คนที่เข้าอันดับก่อนหน้านี้ (ชื่อสุ่ม) ยังไม่เปิดให้ดู
alter table public.farms
  add column title text,
  add column pub uuid; -- รหัสสำหรับเข้าชม สุ่มแยกจากรหัสฟาร์ม เอาไปเปิดเซฟไม่ได้
create unique index farms_title on public.farms (lower(replace(title, ' ', '')));
create unique index farms_pub on public.farms (pub);

-- ตัวอักษรไทย อังกฤษ ตัวเลข เว้นวรรคเดี่ยว 2-20 ตัว ไม่มีสระวรรณยุกต์ซ้อนเกินจริง และเลขติดกันไม่ถึง 6 ตัว (กันเบอร์โทร)
create function farm.title_ok(t text) returns boolean language sql immutable set search_path = ''
as $$ select coalesce(
  length(t) between 2 and 20
  and t ~ '^[A-Za-z0-9ก-ฮะาำเ-ไๅๆฯ๐-๙ัิ-ฺ็-๎ ]+$'
  and t !~ '^[ัิ-ฺ็-๎ ]' and t !~ ' $' and t !~ '  ' and t !~ ' [ัิ-ฺ็-๎]' and t !~ '[A-Za-z0-9๐-๙][ัิ-ฺ็-๎]'
  and t !~ '[ัิ-ฺ็-๎]{3}'
  and replace(t, ' ', '') !~ '[0-9๐-๙]{6}'
  and lower(replace(t, ' ', '')) !~ '(ควย|เหี้ย|เหี่ย|เย็ด|สัส|ไอ้สัตว์|อีสัตว์|หี(?!บ)|แตด(?!ง)|เงี่ยน|กระหรี่|อีดอก|อีตัว|ร่าน(?!อ)|แม่ง|พ่อมึง|แม่มึง|ระยำ|จัญไร|ข่มขืน|โป๊(?!ะ)|ไอ้มืด|แอดมิน|admin|fuck|shit|bitch|cunt|nigg|faggot|porn|penis|vagina|whore|slut|rape|nazi|hitler)'
, false) $$;

-- คืน 'ok' | 'bad' (ชื่อใช้ไม่ได้) | 'taken' (มีคนใช้แล้ว) | 'none' (ยังไม่มีเซฟออนไลน์) ส่ง null เพื่อออกจากอันดับและปิดไม่ให้ใครเข้าชม
create function public.farm_name(code text, title text) returns text
language plpgsql security definer set search_path = ''
as $$
declare key bytea := sha256(convert_to(code, 'UTF8'));
begin
  if code is null or code !~ '^[A-Z2-9]{25}$' then raise exception 'bad request' using errcode = '22023'; end if;
  if title is null then
    update public.farms f set name = null, title = null, pub = null where f.id = key;
  elsif not farm.title_ok(title) then
    return 'bad';
  else
    update public.farms f set title = farm_name.title, pub = coalesce(f.pub, gen_random_uuid()),
      name = coalesce(f.name, array[floor(random() * 20), floor(random() * 20), 10 + floor(random() * 90)]::smallint[]) -- เกมรุ่นก่อนหน้ายังอ่านช่องนี้
      where f.id = key;
  end if;
  return case when found then 'ok' else 'none' end;
exception when unique_violation then return 'taken';
end $$;

create or replace function public.farm_board(code text) returns json
language sql stable security definer set search_path = ''
as $$
  with wk as (select farm.this_week() w),
  board as (select f.id, f.name, f.title, f.pub, f.score, (f.stats->>'level')::int lv from public.farms f, wk where f.week = wk.w and f.name is not null and f.flag is null and f.score > 0),
  me as (select f.* from public.farms f where code ~ '^[A-Z2-9]{25}$' and f.id = sha256(convert_to(code, 'UTF8')))
  select json_build_object(
    'ends', ((select w from wk) + 7)::timestamp at time zone 'Asia/Bangkok',
    'count', (select count(*) from board),
    'top', coalesce((select json_agg(json_build_object('name', t.name, 'title', t.title, 'pub', t.pub, 'score', t.score, 'lv', t.lv, 'me', t.id = (select id from me)) order by t.score desc, t.id) from (select * from board order by score desc, id limit 20) t), '[]'),
    'me', (select json_build_object('name', me.name, 'title', me.title, 'score', case when me.week = wk.w then me.score else 0 end, 'flag', me.week = wk.w and me.flag is not null,
      'rank', (select 1 + count(*) from board where board.score > me.score)) from me, wk));
$$;

-- หน้าตาฟาร์มสำหรับคนเข้าชม เลือกส่งเฉพาะที่เห็นด้วยตา ไม่ส่งเหรียญ เมล็ด ผลสุ่ม หรือตัวเซฟ
create function public.farm_visit(pub uuid) returns json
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
    'plots', (select json_agg(json_build_object('lv', farm.num(p->'lv'), 'k', left(p->>'k', 10), 'done', farm.num(p->'done'), 'wet', p->'wet' = 'true') order by i)
      from jsonb_array_elements(s->'plots') with ordinality q(p, i) where i <= 24));
exception when others then return null;
end $$;

revoke all on function farm.title_ok(text) from public, anon, authenticated;
revoke all on function public.farm_name(text, text) from public, authenticated;
revoke all on function public.farm_visit(uuid) from public, authenticated;
grant execute on function public.farm_name(text, text) to anon;
grant execute on function public.farm_visit(uuid) to anon;
