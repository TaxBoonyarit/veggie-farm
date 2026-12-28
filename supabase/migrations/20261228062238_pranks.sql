-- ส่งของไปแกล้งฟาร์มคนอื่น (หนอน ตั๊กแตน ภัยแล้ง พายุ): ทั้งสองฝ่ายต้องตั้งชื่อฟาร์มเอง (เปิดให้เข้าชม) และเลเวล 5 ขึ้นไป
-- ต่อวัน: แกล้งได้ 3 ฟาร์ม ฟาร์มละครั้ง แต่ละฟาร์มโดนไม่เกิน 3 ครั้ง เป็นพายุไม่เกิน 1 ตัวเลขต้องตรงกับ PRANK ใน dist/data.mjs
create table farm.pranks (
  day date not null, sender bytea not null references public.farms on delete cascade, target bytea not null references public.farms on delete cascade,
  kind text not null check (kind in ('worm', 'locust', 'drought', 'storm')), at timestamptz not null default now(), seen boolean not null default false,
  primary key (day, sender, target));
create index pranks_target on farm.pranks (target, day);
alter table farm.pranks enable row level security;
revoke all on farm.pranks from public, anon, authenticated;

create function farm.prank_rule() returns table (lv integer, sends integer, takes integer, storms integer) language sql immutable set search_path = ''
as $$ select 5, 3, 3, 1 $$;

-- คืน r: ok (left = วันนี้ปล่อยได้อีก) name low gone self young same spent full storm
create function public.farm_prank(code text, pub uuid, kind text) returns json
language plpgsql security definer set search_path = ''
as $$
declare me public.farms; f public.farms; q record; today date := (now() at time zone 'Asia/Bangkok')::date; used integer;
begin
  if code is null or code !~ '^[A-Z2-9]{25}$' or not coalesce(kind in ('worm', 'locust', 'drought', 'storm'), false) then raise exception 'bad request' using errcode = '22023'; end if;
  select * into q from farm.prank_rule();
  select * into me from public.farms x where x.id = sha256(convert_to(code, 'UTF8'));
  if me.id is null or me.title is null then return json_build_object('r', 'name'); end if;
  if coalesce((me.stats->>'level')::int, 0) < q.lv then return json_build_object('r', 'low'); end if;
  select * into f from public.farms x where x.pub = farm_prank.pub and x.title is not null;
  if f.id is null then return json_build_object('r', 'gone'); end if;
  if f.id = me.id then return json_build_object('r', 'self'); end if;
  if coalesce((f.stats->>'level')::int, 0) < q.lv then return json_build_object('r', 'young'); end if;
  perform pg_advisory_xact_lock(7301, 1); -- นับกับเพิ่มต้องไม่แข่งกัน กดพร้อมกันหลายเครื่องก็ไม่เกินโควตา
  select count(*) into used from farm.pranks w where w.day = today and w.sender = me.id;
  if exists (select 1 from farm.pranks w where w.day = today and w.sender = me.id and w.target = f.id) then return json_build_object('r', 'same'); end if;
  if used >= q.sends then return json_build_object('r', 'spent'); end if;
  if (select count(*) from farm.pranks w where w.day = today and w.target = f.id) >= q.takes then return json_build_object('r', 'full'); end if;
  if farm_prank.kind = 'storm' and (select count(*) from farm.pranks w where w.day = today and w.target = f.id and w.kind = 'storm') >= q.storms then return json_build_object('r', 'storm'); end if;
  insert into farm.pranks (day, sender, target, kind) values (today, me.id, f.id, farm_prank.kind);
  delete from farm.pranks w where w.day < today - 7;
  return json_build_object('r', 'ok', 'left', q.sends - used - 1);
end $$;

-- ของแกล้งที่มาถึงและยังไม่เคยส่งให้เจ้าของฟาร์ม เกิน 2 วันหายไปเอง คืนเฉพาะชื่อกับรหัสเข้าชมที่เห็นบนอันดับอยู่แล้ว
create function public.farm_pranks(code text) returns json
language plpgsql security definer set search_path = ''
as $$
declare key bytea := sha256(convert_to(code, 'UTF8')); list json;
begin
  if code is null or code !~ '^[A-Z2-9]{25}$' then raise exception 'bad request' using errcode = '22023'; end if;
  with got as (update farm.pranks w set seen = true where w.target = key and not w.seen returning w.sender, w.at, w.kind)
    select coalesce(json_agg(json_build_object('title', f.title, 'pub', f.pub, 'kind', g.kind) order by g.at), '[]') into list from got g join public.farms f on f.id = g.sender
    where g.at > now() - interval '2 days' and f.title is not null;
  return list;
end $$;

revoke all on function farm.prank_rule() from public, anon, authenticated;
revoke all on function public.farm_prank(text, uuid, text) from public, authenticated;
revoke all on function public.farm_pranks(text) from public, authenticated;
grant execute on function public.farm_prank(text, uuid, text) to anon;
grant execute on function public.farm_pranks(text) to anon;
