-- คนที่หายไปเกิน 10 วันต้องได้ค่าปรับที่ค้างอยู่ตอนกลับมา ส่วนอื่นเหมือน 20261229034958_shield.sql ทุกอย่าง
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
  delete from farm.pranks w where w.day < today - 10 and (w.seen or w.fine = 0 or w.day < today - 365); -- ค่าปรับที่เจ้าของสวนยังไม่ได้รับ เก็บไว้ให้จนกว่าจะกลับมา
  return json_build_object('r', case st when 'hit' then 'ok' else st end, 'left', q.sends - used - 1, 'fine', pay, 'veg', crop, 'n', cnt, 'gain', won);
end $$;
