-- เซฟออนไลน์: 1 แถวต่อ 1 รหัสฟาร์ม เก็บเฉพาะค่าแฮชของรหัส คนที่เห็นตารางก็เปิดเซฟใครไม่ได้
create table public.farms (
  id bytea primary key,
  save text not null check (length(save) between 10 and 16000),
  ver integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.farms enable row level security;
-- ไม่มี policy และไม่ให้สิทธิ์ตรง: เข้าถึงได้ทางฟังก์ชันด้านล่างซึ่งต้องรู้รหัสเท่านั้น
revoke all on public.farms from public, anon, authenticated;

create function public.farm_get(code text) returns json
language sql stable security definer set search_path = ''
as $$
  select json_build_object('ver', f.ver, 'save', f.save, 'at', f.updated_at)
  from public.farms f
  where code ~ '^[A-Z2-9]{25}$' and f.id = sha256(convert_to(code, 'UTF8'));
$$;

-- ver = เลขรุ่นที่เครื่องนี้รู้จัก ถ้าไม่ตรงแปลว่าอีกเครื่องเซฟไปแล้ว คืนของที่มีอยู่โดยไม่เขียนทับ
create function public.farm_put(code text, save text, ver integer) returns json
language plpgsql security definer set search_path = ''
as $$
declare
  key bytea := sha256(convert_to(code, 'UTF8'));
  cur public.farms;
begin
  if code !~ '^[A-Z2-9]{25}$' or save !~ '^VF2\.' or length(save) > 16000 then
    raise exception 'bad request' using errcode = '22023';
  end if;
  update public.farms f set save = farm_put.save, ver = f.ver + 1, updated_at = now()
    where f.id = key and f.ver = farm_put.ver returning * into cur;
  if found then return json_build_object('ok', true, 'ver', cur.ver); end if;
  select * into cur from public.farms f where f.id = key;
  if found then return json_build_object('ok', false, 'ver', cur.ver, 'save', cur.save, 'at', cur.updated_at); end if;
  if (select count(*) from public.farms) >= 20000 then
    raise exception 'full' using errcode = '53100';
  end if;
  insert into public.farms (id, save) values (key, farm_put.save) on conflict do nothing returning * into cur;
  if not found then return json_build_object('ok', false, 'ver', 0); end if;
  return json_build_object('ok', true, 'ver', cur.ver);
end;
$$;

revoke all on function public.farm_get(text) from public, authenticated;
revoke all on function public.farm_put(text, text, integer) from public, authenticated;
grant execute on function public.farm_get(text) to anon;
grant execute on function public.farm_put(text, text, integer) to anon;
