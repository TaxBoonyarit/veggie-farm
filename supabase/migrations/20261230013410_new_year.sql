-- ชุดปีใหม่ 2570 แจกฟรี: ให้หน้าเยี่ยมฟาร์มและแท่นอันดับรู้จัก suit4 (ราคา 0)
create or replace function farm.homes() returns table (k text, cost integer) language sql immutable set search_path = ''
as $$ values ('fence', 3000), ('bed', 5000), ('scare', 8000), ('lamp', 15000), ('pond', 30000), ('roof1', 4000), ('roof2', 4000), ('roof3', 50000), ('suit1', 15000), ('suit2', 30000), ('suit3', 60000), ('suit4', 0) $$;

create or replace function farm.outfit(save text) returns jsonb language plpgsql immutable set search_path = ''
as $$
declare s jsonb := convert_from(decode(split_part(save, '.', 3), 'base64'), 'UTF8')::jsonb; w integer := least(farm.num(s->'home'->'suit'), 4);
begin
  return (select jsonb_object_agg(k, least(farm.num(s->'on'->k), 10)) from unnest(array['hat', 'shirt', 'shoes', 'pet', 'neck']) k)
    || jsonb_build_object('suit', case when s->'home'->'own' ? ('suit' || w) then w else 0 end);
exception when others then return null;
end $$;

revoke all on all functions in schema farm from public, anon, authenticated;
