-- กันยิงสร้างฟาร์มปลอมรัว ๆ: ฟาร์มใหม่รวมทั้งเกมไม่เกิน 200 ต่อชั่วโมง ฟาร์มที่มีอยู่แล้วเซฟได้ตามปกติ
create index farms_created_at on public.farms (created_at);
create or replace function public.farm_put(code text, save text, ver integer) returns json
language plpgsql security definer set search_path = ''
as $$
declare
  key bytea := sha256(convert_to(code, 'UTF8'));
  cur public.farms;
begin
  if code is null or save is null or ver is null
     or code !~ '^[A-Z2-9]{25}$' or save !~ '^VF2\.' or length(save) > 16000 then
    raise exception 'bad request' using errcode = '22023';
  end if;
  update public.farms f set save = farm_put.save, ver = f.ver + 1, updated_at = now()
    where f.id = key and f.ver = farm_put.ver returning * into cur;
  if found then return json_build_object('ok', true, 'ver', cur.ver); end if;
  select * into cur from public.farms f where f.id = key;
  if found then return json_build_object('ok', false, 'ver', cur.ver, 'save', cur.save, 'at', cur.updated_at); end if;
  if (select count(*) from public.farms f where f.created_at > now() - interval '1 hour') >= 200
     or (select count(*) from public.farms) >= 20000 then
    raise exception 'too many new farms' using errcode = '53400';
  end if;
  insert into public.farms (id, save) values (key, farm_put.save) on conflict do nothing returning * into cur;
  if not found then return json_build_object('ok', false, 'ver', 0); end if;
  return json_build_object('ok', true, 'ver', cur.ver);
end;
$$;
