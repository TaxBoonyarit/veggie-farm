-- แท่นรางวัล เหรียญสะสม และผลสัปดาห์ก่อน
alter table public.farms add column medals smallint[] not null default '{0,0,0}'; -- [ทอง เงิน ทองแดง]
create table farm.results (week date not null, id bytea not null references public.farms on delete cascade, score bigint not null, primary key (week, id)); -- คะแนนสุดท้ายของสัปดาห์ที่จบแล้ว
alter table farm.results enable row level security;
revoke all on farm.results from public, anon, authenticated;

-- คะแนนของสัปดาห์หนึ่ง: ฟาร์มที่เริ่มสัปดาห์ใหม่แล้วอยู่ใน results ที่ยังไม่กลับมาเล่นยังอยู่ใน farms
create function farm.standing(w date) returns table (id bytea, score bigint) language sql stable set search_path = ''
as $$ select r.id, r.score from farm.results r where r.week = w
  union all select f.id, f.score from public.farms f where f.week = w and f.name is not null and f.flag is null and f.score > 0 $$;

-- ชุดที่ใส่ เอาไว้โชว์บนแท่น
create function farm.outfit(save text) returns jsonb language plpgsql immutable set search_path = ''
as $$
declare s jsonb := convert_from(decode(split_part(save, '.', 3), 'base64'), 'UTF8')::jsonb;
begin
  return (select jsonb_object_agg(k, least(farm.num(s->'on'->k), 5)) from unnest(array['hat', 'shirt', 'shoes', 'pet', 'neck']) k);
exception when others then return null;
end $$;

-- จบสัปดาห์: ทำตอนฟาร์มเซฟครั้งแรกของสัปดาห์ใหม่ อันดับตอนนั้นนิ่งแล้วเพราะไม่มีใครเพิ่มคะแนนสัปดาห์เก่าได้อีก
create function farm.close_week() returns trigger language plpgsql set search_path = ''
as $$
declare place integer; total integer;
begin
  if old.week is not null and old.week < farm.this_week() and new.week is distinct from old.week and old.name is not null and old.flag is null and old.score > 0 then
    select 1 + count(*) filter (where b.score > old.score), count(*) into place, total from farm.standing(old.week) b;
    insert into farm.results values (old.week, old.id, old.score) on conflict do nothing;
    if place <= 3 and total >= 3 then new.medals[place] := least(new.medals[place] + 1, 999); end if; -- ต้องมีคนแข่งอย่างน้อย 3 ฟาร์ม
    delete from farm.results r where r.week < farm.this_week() - 60;
  end if;
  return new;
exception when others then return new; -- เหรียญรางวัลพลาดได้ เซฟต้องไม่พลาด
end $$;
create trigger farms_score_close before update of save on public.farms for each row execute function farm.close_week(); -- ชื่ออยู่หลัง farms_score จึงทำงานทีหลังและเห็นสัปดาห์ใหม่แล้ว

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

revoke all on all functions in schema farm from public, anon, authenticated;
