-- เลิกใช้เซฟออนไลน์แล้วเปิดใหม่ (เซฟเดิม รหัสใหม่): คนที่กดออกจากอันดับต้องไม่ถูกพากลับมา และคนที่เล่นต่อต้องไม่หายจากอันดับเพราะรหัสเก่าที่ทิ้งไปแล้วถือชื่ออยู่
create or replace function farm.enlist() returns trigger language plpgsql set search_path = ''
as $$
declare o record;
begin
  if new.name is null and not new.quiet and coalesce((new.stats->>'level')::int, 0) >= 2 then
    select f.id, f.name, f.title, f.quiet, f.updated_at into o from public.farms f
      where f.id <> new.id and (f.quiet or f.name is not null) and f.stats->>'seed' = new.stats->>'seed' order by f.updated_at desc limit 1;
    if not found then
      new.name := array[floor(random() * 20), floor(random() * 20), 10 + floor(random() * 90)]::smallint[];
    elsif o.quiet then
      new.quiet := true;
    elsif o.title is null and o.updated_at < now() - interval '1 day' then -- แถวเก่าไม่มีใครเล่นแล้ว ย้ายชื่อสุ่มมา ขึ้นอันดับแค่แถวเดียวเหมือนเดิม
      update public.farms f set name = null where f.id = o.id;
      new.name := o.name;
    end if;
  end if;
  return new;
exception when others then return new; -- ชื่อพลาดได้ เซฟต้องไม่พลาด
end $$;
revoke all on function farm.enlist() from public, anon, authenticated;
