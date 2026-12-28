-- ยาม ตำรวจ และขโมยผัก: เซิร์ฟเวอร์เป็นคนทอยผล ดูยาม ตำรวจ สัตว์เลี้ยง และตะกร้าจากเซฟออนไลน์ล่าสุด
-- ตัวเลขต้องตรงกับ GUARDS POLICE STEAL PRANKS ใน dist/data.mjs (tests/board.test.mjs ตรวจให้)
alter table farm.pranks drop constraint pranks_kind_check;
alter table farm.pranks add constraint pranks_kind_check check (kind in ('worm', 'locust', 'drought', 'storm', 'steal')),
  add column state text not null default 'hit' check (state in ('hit', 'block', 'caught', 'miss')),
  add column fine integer not null default 0, -- คนทำจ่ายให้เจ้าของสวน
  add column veg text, add column n integer not null default 0, add column gain integer not null default 0; -- ผักที่โดนขโมย และเหรียญที่ขโมยได้
create index pranks_sender on farm.pranks (sender, at);

create function farm.duty() returns table (guards integer[], police integer, pets integer[], most integer, take integer) language sql immutable set search_path = ''
as $$ select array[50, 75, 100], 60, array[20, 30, 40, 55, 70], 80, 5 $$;
create function farm.fines() returns table (kind text, fine integer) language sql immutable set search_path = ''
as $$ values ('worm', 200), ('drought', 500), ('locust', 600), ('storm', 1200), ('steal', 1000) $$;

-- เวรยามและสัตว์เลี้ยงจากเซฟ อ่านไม่ออกถือว่าไม่มี เวลาเลิกงานเกิน 25 ชั่วโมงข้างหน้าถือว่าปลอม
create function farm.watch(save text) returns jsonb language plpgsql stable set search_path = ''
as $$
declare s jsonb := convert_from(decode(split_part(save, '.', 3), 'base64'), 'UTF8')::jsonb; q record; t numeric := extract(epoch from now()) * 1000; pet integer := least(farm.num(s->'on'->'pet'), 5);
begin
  select * into q from farm.duty();
  return jsonb_build_object(
    'guard', case when farm.num(s->'guard'->'until') between t and t + 90000000 then coalesce(q.guards[least(farm.num(s->'guard'->'k'), 2)::int + 1], 0) else 0 end,
    'police', farm.num(s->'police') between t and t + 90000000,
    'steal', case when pet > 0 and s->'own' ? ('pet' || (pet - 1)) then least(q.pets[pet] + least(farm.num(s->'own'->('pet' || (pet - 1))), 10), q.most) else 0 end,
    'basket', coalesce(s->'basket', '{}'));
exception when others then return '{"guard": 0, "police": false, "steal": 0, "basket": {}}';
end $$;

-- คืน r: ok block caught miss (left = วันนี้ไปได้อีก) name low gone self young same spent full storm nopet empty
create function public.farm_act(code text, pub uuid, kind text) returns json
language plpgsql security definer set search_path = ''
as $$
declare me public.farms; f public.farms; q record; d record; mine jsonb; his jsonb; loot record; today date := (now() at time zone 'Asia/Bangkok')::date; used integer; st text := 'hit'; pay integer := 0; cnt integer := 0; won integer := 0; crop text;
begin
  if code is null or code !~ '^[A-Z2-9]{25}$' or not coalesce(kind in ('worm', 'locust', 'drought', 'storm', 'steal'), false) then raise exception 'bad request' using errcode = '22023'; end if;
  select * into q from farm.prank_rule();
  select * into d from farm.duty();
  select * into me from public.farms x where x.id = sha256(convert_to(code, 'UTF8'));
  if me.id is null or me.title is null then return json_build_object('r', 'name'); end if;
  if coalesce((me.stats->>'level')::int, 0) < q.lv then return json_build_object('r', 'low'); end if;
  select * into f from public.farms x where x.pub = farm_act.pub and x.title is not null;
  if f.id is null then return json_build_object('r', 'gone'); end if;
  if f.id = me.id then return json_build_object('r', 'self'); end if;
  if coalesce((f.stats->>'level')::int, 0) < q.lv then return json_build_object('r', 'young'); end if;
  perform pg_advisory_xact_lock(7301, 1); -- นับกับเพิ่มต้องไม่แข่งกัน กดพร้อมกันหลายเครื่องก็ไม่เกินโควตา
  select count(*) into used from farm.pranks w where w.day = today and w.sender = me.id;
  if exists (select 1 from farm.pranks w where w.day = today and w.sender = me.id and w.target = f.id) then return json_build_object('r', 'same'); end if;
  if used >= q.sends then return json_build_object('r', 'spent'); end if;
  if (select count(*) from farm.pranks w where w.day = today and w.target = f.id) >= q.takes then return json_build_object('r', 'full'); end if;
  if farm_act.kind = 'storm' and (select count(*) from farm.pranks w where w.day = today and w.target = f.id and w.kind = 'storm') >= q.storms then return json_build_object('r', 'storm'); end if;
  his := farm.watch(f.save);
  if farm_act.kind = 'steal' then
    mine := farm.watch(me.save);
    if (mine->>'steal')::int = 0 then return json_build_object('r', 'nopet'); end if;
    select c.k, c.sell, farm.num(his->'basket'->c.k) have into loot from farm.crops() c where farm.num(his->'basket'->c.k) >= 1 order by c.sell * least(ceil(farm.num(his->'basket'->c.k) / 5), d.take) desc limit 1;
    if not found then return json_build_object('r', 'empty'); end if;
  end if;
  if (his->>'police')::boolean and random() * 100 < d.police then
    st := 'caught'; -- ปรับได้ไม่เกินเหรียญที่คนร้ายมี
    select least(x.fine, coalesce((me.stats->>'coins')::numeric, 0))::int into pay from farm.fines() x where x.kind = farm_act.kind;
  elsif random() * 100 < (his->>'guard')::int then st := 'block';
  elsif farm_act.kind = 'steal' then
    if random() * 100 < (mine->>'steal')::int then crop := loot.k; cnt := least(ceil(loot.have / 5), d.take)::int; won := cnt * loot.sell; else st := 'miss'; end if;
  end if;
  insert into farm.pranks (day, sender, target, kind, state, fine, veg, n, gain) values (today, me.id, f.id, farm_act.kind, st, pay, crop, cnt, won);
  delete from farm.pranks w where w.day < today - 10;
  return json_build_object('r', case st when 'hit' then 'ok' else st end, 'left', q.sends - used - 1, 'fine', pay, 'veg', crop, 'n', cnt, 'gain', won);
end $$;

-- วันนี้ (เวลาไทย) ไปฟาร์มไหนมาแล้ว และไปได้อีกกี่ฟาร์ม ให้เกมบอกก่อนกด เปลี่ยนเครื่องก็ยังตรงกัน
create function public.farm_today(code text) returns json
language plpgsql stable security definer set search_path = ''
as $$
begin
  if code is null or code !~ '^[A-Z2-9]{25}$' then raise exception 'bad request' using errcode = '22023'; end if;
  return (select json_build_object('left', greatest((select r.sends from farm.prank_rule() r) - count(*), 0), 'done', coalesce(json_agg(f.pub) filter (where f.pub is not null), '[]'))
    from farm.pranks w join public.farms f on f.id = w.target where w.sender = sha256(convert_to(code, 'UTF8')) and w.day = (now() at time zone 'Asia/Bangkok')::date);
end $$;

-- เรื่องที่เกิดในสวนและยังไม่เคยบอกเจ้าของ ค่าปรับไม่หมดอายุ ส่วนของแกล้งเกิน 2 วันหายไปเอง
create function public.farm_news(code text) returns json
language plpgsql security definer set search_path = ''
as $$
declare key bytea := sha256(convert_to(code, 'UTF8')); list json;
begin
  if code is null or code !~ '^[A-Z2-9]{25}$' then raise exception 'bad request' using errcode = '22023'; end if;
  with got as (update farm.pranks w set seen = true where w.target = key and not w.seen returning w.*)
    select coalesce(json_agg(json_build_object('title', f.title, 'pub', f.pub, 'kind', g.kind, 'state', g.state, 'fine', g.fine, 'veg', g.veg, 'n', g.n) order by g.at), '[]') into list from got g join public.farms f on f.id = g.sender
    where g.fine > 0 or (g.at > now() - interval '2 days' and f.title is not null);
  return list;
end $$;

-- เกม 0.8.0-0.10.0 ที่ยังค้างในเครื่อง: รับได้เฉพาะของแกล้งที่โดนจริง เรื่องอื่นรอเกมรุ่นใหม่มาอ่าน
create or replace function public.farm_prank(code text, pub uuid, kind text) returns json
language plpgsql security definer set search_path = ''
as $$ begin
  if not coalesce(kind in ('worm', 'locust', 'drought', 'storm'), false) then raise exception 'bad request' using errcode = '22023'; end if;
  return public.farm_act(code, pub, kind);
end $$;
create or replace function public.farm_pranks(code text) returns json
language plpgsql security definer set search_path = ''
as $$
declare key bytea := sha256(convert_to(code, 'UTF8')); list json;
begin
  if code is null or code !~ '^[A-Z2-9]{25}$' then raise exception 'bad request' using errcode = '22023'; end if;
  with got as (update farm.pranks w set seen = true where w.target = key and not w.seen and w.state = 'hit' and w.kind <> 'steal' returning w.sender, w.at, w.kind)
    select coalesce(json_agg(json_build_object('title', f.title, 'pub', f.pub, 'kind', g.kind) order by g.at), '[]') into list from got g join public.farms f on f.id = g.sender
    where g.at > now() - interval '2 days' and f.title is not null;
  return list;
end $$;

-- เหรียญจากขโมยและค่าปรับที่เซิร์ฟเวอร์จดไว้ ไม่ถือว่าผิดปกติ
create or replace function farm.score() returns trigger language plpgsql set search_path = ''
as $$
declare cur jsonb; why text; wk date := farm.this_week(); extra numeric;
begin
  cur := farm.digest(new.save);
  if new.flag = 'read' or new.week is distinct from wk then new.flag := null; end if;
  if new.base is null or (new.base->>'seed') is distinct from (cur->>'seed') then
    new.base := cur; new.base_at := now(); new.week := wk; new.week_from := (cur->>'earned')::numeric::bigint; new.score := 0; -- ฟาร์มใหม่หรือเปลี่ยนไปใช้อีกฟาร์ม เริ่มนับใหม่
  else
    if new.week is distinct from wk then -- เริ่มนับและเริ่มเทียบใหม่ทุกสัปดาห์
      new.week := wk; new.week_from := (new.stats->>'earned')::numeric::bigint; new.base := new.stats; new.base_at := old.updated_at;
    end if;
    select coalesce(sum(case when w.sender = new.id then w.gain else w.fine end), 0) into extra from farm.pranks w where new.id in (w.sender, w.target) and w.at > new.base_at - interval '3 days';
    why := farm.suspect(new.base, cur || jsonb_build_object('coins', (cur->>'coins')::numeric - extra), extract(epoch from now() - new.base_at));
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

revoke all on all functions in schema farm from public, anon, authenticated;
revoke all on function public.farm_act(text, uuid, text) from public, authenticated;
revoke all on function public.farm_news(text) from public, authenticated;
revoke all on function public.farm_today(text) from public, authenticated;
grant execute on function public.farm_today(text) to anon;
grant execute on function public.farm_act(text, uuid, text) to anon;
grant execute on function public.farm_news(text) to anon;
