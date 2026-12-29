-- อุดช่องโกงอันดับ: ล้างธงด้วยเซฟเพี้ยน จำนวนออเดอร์ปลอม ตะกร้าปลอม และเงินที่เพิ่มเร็วเกินเวลาจริง
-- และคนที่ขโมยแล้วลบชื่อฟาร์ม เจ้าของสวนยังได้ข่าว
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
  -- เงินต่อผัก: ออเดอร์ 1.4 x ชุดกับสัตว์เลี้ยง 1.45 + ดิน 0.2 = ไม่เกิน 2.4 เท่าของราคาขาย
  if (d->>'earned')::numeric > 2.4 * greatest((d->>'veg')::numeric + (a->>'bag')::numeric, 0) + 10 * n + 2000 then return 'earned'; end if;
  -- เพดานรวมต่อเวลาจริง ใช้กับทุกที่มาของเงิน คนเล่นหนักสุดที่จำลองได้ไม่ถึง 500,000 ต่อวัน
  if (d->>'earned')::numeric > 500000 * (secs / 86400 + 1) then return 'fast'; end if;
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
  new.flag := coalesce(new.flag, 'read'); -- ห้ามทับธงเดิม ไม่งั้นส่งเซฟเพี้ยนแล้วล้างธงได้
  return new;
end $$;

create or replace function public.farm_news(code text) returns json
language plpgsql security definer set search_path = ''
as $$
declare key bytea := sha256(convert_to(code, 'UTF8')); list json;
begin
  if code is null or code !~ '^[A-Z2-9]{25}$' then raise exception 'bad request' using errcode = '22023'; end if;
  with got as (update farm.pranks w set seen = true where w.target = key and not w.seen returning w.*)
    select coalesce(json_agg(json_build_object('title', coalesce(f.title, 'ไม่ทราบชื่อ'), 'pub', f.pub, 'kind', g.kind, 'state', g.state, 'fine', g.fine, 'veg', g.veg, 'n', g.n) order by g.at), '[]') into list from got g join public.farms f on f.id = g.sender
    where g.fine > 0 or (g.at > now() - interval '2 days');
  return list;
end $$;

revoke all on all functions in schema farm from public, anon, authenticated;
