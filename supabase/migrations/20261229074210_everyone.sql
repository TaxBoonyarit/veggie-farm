-- ทุกฟาร์มขึ้นอันดับเอง ใช้ชื่อสุ่มจากรายการในเกม ไม่มีข้อมูลส่วนตัว
-- ชื่อสุ่มยังเข้าชม แกล้ง หรือขโมยไม่ได้ ต้องตั้งชื่อเอง (title) ก่อน คนที่กดออกจากอันดับ (quiet) ไม่ถูกพากลับมา
alter table public.farms add column quiet boolean not null default false;
create function farm.enlist() returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.name is null and not new.quiet and coalesce((new.stats->>'level')::int, 0) >= 2
     and not exists (select 1 from public.farms f where f.id <> new.id and f.name is not null and f.stats->>'seed' = new.stats->>'seed') then -- เซฟเดียวกันเปิดจากสองเครื่อง ขึ้นอันดับแค่ฟาร์มเดียว
    new.name := array[floor(random() * 20), floor(random() * 20), 10 + floor(random() * 90)]::smallint[];
  end if;
  return new;
exception when others then return new; -- ชื่อพลาดได้ เซฟต้องไม่พลาด
end $$;
create trigger farms_score_enlist before insert or update of save on public.farms for each row execute function farm.enlist(); -- ชื่ออยู่หลัง farms_score จึงเห็น stats ล่าสุด

create or replace function public.farm_name(code text, title text) returns text
language plpgsql security definer set search_path = ''
as $$
declare key bytea := sha256(convert_to(code, 'UTF8'));
begin
  if code is null or code !~ '^[A-Z2-9]{25}$' then raise exception 'bad request' using errcode = '22023'; end if;
  if title is null then
    update public.farms f set name = null, title = null, pub = null, quiet = true where f.id = key;
  elsif not farm.title_ok(title) then
    return 'bad';
  else
    update public.farms f set title = farm_name.title, pub = coalesce(f.pub, gen_random_uuid()), quiet = false,
      name = coalesce(f.name, array[floor(random() * 20), floor(random() * 20), 10 + floor(random() * 90)]::smallint[]) -- เกมรุ่นก่อนหน้ายังอ่านช่องนี้
      where f.id = key;
  end if;
  return case when found then 'ok' else 'none' end;
exception when unique_violation then return 'taken';
end $$;

-- เลิกแบ่งลีก กลับไปใช้ตารางเดียว
create or replace function public.farm_board(code text) returns json
language sql stable security definer set search_path = ''
as $$
  with wk as (select farm.this_week() w),
  board as (select f.id, f.name, f.title, f.pub, f.score, f.medals, f.save, (f.stats->>'level')::int lv from public.farms f, wk where f.week = wk.w and f.name is not null and f.flag is null and f.score > 0),
  me as (select f.* from public.farms f where code ~ '^[A-Z2-9]{25}$' and f.id = sha256(convert_to(code, 'UTF8'))),
  top as (select *, row_number() over (order by score desc, id) n from (select * from board order by score desc, id limit 20) q),
  past as (select st.id, st.score from wk, farm.standing(wk.w - 7) st join public.farms f on f.id = st.id where f.name is not null)
  select json_build_object(
    'ends', ((select w from wk) + 7)::timestamp at time zone 'Asia/Bangkok',
    'left', floor(extract(epoch from (((select w from wk) + 7)::timestamp at time zone 'Asia/Bangkok') - now())),
    'count', (select count(*) from board),
    'top', coalesce((select json_agg(json_build_object('name', t.name, 'title', t.title, 'pub', t.pub, 'score', t.score, 'lv', t.lv, 'medals', t.medals, 'me', t.id = (select id from me),
      'on', case when t.n <= 3 and t.title is not null then farm.outfit(t.save) end) order by t.n) from top t), '[]'), -- โชว์ชุดเฉพาะคนที่ตั้งชื่อเอง ซึ่งรับรู้แล้วว่าคนอื่นเห็นฟาร์ม
    'me', (select json_build_object('name', me.name, 'title', me.title, 'medals', me.medals, 'score', case when me.week = wk.w then me.score else 0 end, 'flag', me.week = wk.w and me.flag is not null,
      'rank', (select 1 + count(*) from board where board.score > case when me.week = wk.w then me.score else 0 end)) from me, wk),
    'past', (select json_build_object('count', count(*), 'mine', (select 1 + count(*) from past p, past m where m.id = (select id from me) and p.score > m.score having exists (select 1 from past where id = (select id from me))),
      'champ', (select json_build_object('name', f.name, 'title', f.title, 'score', p.score) from past p join public.farms f on f.id = p.id order by p.score desc, p.id limit 1)) from past));
$$;
drop function farm.league(jsonb);

revoke all on all functions in schema farm from public, anon, authenticated;
