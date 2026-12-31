-- Kjør dette i Supabase Dashboard -> SQL Editor -> New query, ETTER
-- migration_gruppeadmin_redigerer.sql.
-- Trygt å kjøre på nytt (idempotent).
--
-- En gruppe kan ha sin egen versjon av en oppskrift en annen gruppe har delt
-- med den. Versjonen ligger i recipe_versions og vises i stedet for
-- originalen (se src/lib/recipeVersions.ts). Raden i recipes røres aldri.

create table if not exists recipe_versions (
  recipe_id uuid not null references recipes(id) on delete cascade,
  -- Mottakergruppen, som versjonen gjelder for.
  family_id uuid not null references families(id) on delete cascade,
  title text not null,
  description text,
  ingredients jsonb not null,
  steps jsonb not null,
  image_url text,
  tags text[] not null default '{}',
  servings int,
  -- Sann når originalen er endret etter at versjonen ble laget. Settes av
  -- trg_flag_recipe_versions og nullstilles når gruppen beholder sin versjon.
  original_changed boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (recipe_id, family_id)
);

create index if not exists recipe_versions_family_id_idx on recipe_versions (family_id);

alter table recipe_versions enable row level security;

revoke all on recipe_versions from anon, authenticated;
grant select, insert, update, delete on recipe_versions to authenticated;
grant all on recipe_versions to service_role;

-- Er oppskriften delt med gruppen akkurat nå? Speiler de tre delingstypene i
-- SELECT-policyen på recipes (migration_family_groups.sql).
create or replace function recipe_shared_with_family(p_recipe_id uuid, p_family_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from family_shares fs
    where fs.to_family_id = p_family_id
      and fs.status = 'accepted'
      and (
        (fs.share_type = 'recipe' and fs.recipe_id = p_recipe_id)
        or (fs.share_type = 'collection' and exists (
          select 1 from collection_recipes cr
          where cr.collection_id = fs.collection_id and cr.recipe_id = p_recipe_id
        ))
        or (fs.share_type = 'whole_family' and exists (
          select 1 from recipes r
          where r.id = p_recipe_id and r.family_id = fs.from_family_id
        ))
      )
  );
$$;

revoke execute on function recipe_shared_with_family(uuid, uuid) from public, anon;
grant execute on function recipe_shared_with_family(uuid, uuid) to authenticated, service_role;

drop policy if exists "Medlemmer kan se gruppens versjoner" on recipe_versions;
create policy "Medlemmer kan se gruppens versjoner"
  on recipe_versions for select
  to authenticated
  using (family_id in (select family_id from family_members where user_id = auth.uid()));

drop policy if exists "Medlemmer kan lage versjon av delte oppskrifter" on recipe_versions;
create policy "Medlemmer kan lage versjon av delte oppskrifter"
  on recipe_versions for insert
  to authenticated
  with check (
    family_id in (select family_id from family_members where user_id = auth.uid())
    and recipe_shared_with_family(recipe_id, family_id)
  );

drop policy if exists "Medlemmer kan endre gruppens versjoner" on recipe_versions;
create policy "Medlemmer kan endre gruppens versjoner"
  on recipe_versions for update
  to authenticated
  using (family_id in (select family_id from family_members where user_id = auth.uid()))
  with check (
    family_id in (select family_id from family_members where user_id = auth.uid())
    and recipe_shared_with_family(recipe_id, family_id)
  );

drop policy if exists "Medlemmer kan tilbakestille gruppens versjoner" on recipe_versions;
create policy "Medlemmer kan tilbakestille gruppens versjoner"
  on recipe_versions for delete
  to authenticated
  using (family_id in (select family_id from family_members where user_id = auth.uid()));

-- Hvem som sist endret innholdet. Gjelder ikke når bare original_changed endres.
create or replace function stamp_recipe_version()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_stamp_recipe_version on recipe_versions;
create trigger trg_stamp_recipe_version
  before insert or update of title, description, ingredients, steps, image_url, tags, servings
  on recipe_versions
  for each row execute function stamp_recipe_version();

-- Si fra til gruppene med egen versjon når originalen endres.
create or replace function flag_recipe_versions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update recipe_versions set original_changed = true where recipe_id = new.id;
  return null;
end;
$$;

drop trigger if exists trg_flag_recipe_versions on recipes;
create trigger trg_flag_recipe_versions
  after update of title, description, ingredients, steps, image_url, servings on recipes
  for each row
  when (
    (old.title, old.description, old.ingredients, old.steps, old.image_url, old.servings)
    is distinct from
    (new.title, new.description, new.ingredients, new.steps, new.image_url, new.servings)
  )
  execute function flag_recipe_versions();

-- =========================================================================
-- Når delingen tar slutt, blir versjonen en vanlig oppskrift i gruppen, og
-- gruppens ukesmeny peker videre på den.
-- =========================================================================

create or replace function detach_recipe_version(p_recipe_id uuid, p_family_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_version recipe_versions%rowtype;
  v_owner_id uuid;
  v_new_id uuid;
begin
  delete from recipe_versions
  where recipe_id = p_recipe_id and family_id = p_family_id
  returning * into v_version;
  if not found then
    return;
  end if;

  -- Den som sist endret versjonen eier den, hvis hen fortsatt er i gruppen.
  select user_id into v_owner_id from family_members
  where family_id = p_family_id
  order by (user_id is not distinct from v_version.updated_by) desc, (role = 'admin') desc, joined_at
  limit 1;
  if v_owner_id is null then
    return;
  end if;

  insert into recipes (
    title, description, ingredients, steps, image_url, tags, servings, total_minutes, kind, owner_id, family_id
  )
  select
    v_version.title, v_version.description, v_version.ingredients, v_version.steps, v_version.image_url,
    v_version.tags, v_version.servings, r.total_minutes, r.kind, v_owner_id, p_family_id
  from recipes r where r.id = p_recipe_id
  returning id into v_new_id;

  update menu_days set recipe_id = v_new_id
  where family_id = p_family_id and recipe_id = p_recipe_id;

  update menu_days
  set extra_dishes = (
    select jsonb_agg(
      case when dish ->> 'recipe_id' = p_recipe_id::text
        then jsonb_set(dish, '{recipe_id}', to_jsonb(v_new_id::text))
        else dish
      end order by position)
    from jsonb_array_elements(extra_dishes) with ordinality as d(dish, position)
  )
  where family_id = p_family_id
    and extra_dishes @> jsonb_build_array(jsonb_build_object('recipe_id', p_recipe_id));
end;
$$;

revoke execute on function detach_recipe_version(uuid, uuid) from public, anon, authenticated;

-- Før sletting, mens originalen fortsatt finnes. Triggere kjøres alfabetisk,
-- og denne må komme før trg_clear_menu_day_on_recipe_delete.
create or replace function detach_versions_on_recipe_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_family_id uuid;
begin
  for v_family_id in select family_id from recipe_versions where recipe_id = old.id loop
    perform detach_recipe_version(old.id, v_family_id);
  end loop;
  return old;
end;
$$;

drop trigger if exists trg_behold_versjoner_on_recipe_delete on recipes;
create trigger trg_behold_versjoner_on_recipe_delete
  before delete on recipes
  for each row execute function detach_versions_on_recipe_delete();

create or replace function detach_unshared_versions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_version record;
begin
  if tg_table_name = 'family_shares' then
    for v_version in
      select recipe_id, family_id from recipe_versions
      where family_id = old.to_family_id
        and not recipe_shared_with_family(recipe_id, family_id)
    loop
      perform detach_recipe_version(v_version.recipe_id, v_version.family_id);
    end loop;
  else
    for v_version in
      select recipe_id, family_id from recipe_versions
      where recipe_id = old.recipe_id
        and not recipe_shared_with_family(recipe_id, family_id)
    loop
      perform detach_recipe_version(v_version.recipe_id, v_version.family_id);
    end loop;
  end if;
  return null;
end;
$$;

-- Utsatt til slutten av transaksjonen: sync_recipe_tags_to_collections sletter
-- og legger inn igjen alle koblingene hver gang etikettene lagres, og da er
-- oppskriften bare tilsynelatende ute av samlingen et øyeblikk.
drop trigger if exists trg_detach_versions_on_share_update on family_shares;
create constraint trigger trg_detach_versions_on_share_update
  after update on family_shares
  deferrable initially deferred
  for each row
  when (old.status = 'accepted' and new.status <> 'accepted')
  execute function detach_unshared_versions();

drop trigger if exists trg_detach_versions_on_share_delete on family_shares;
create constraint trigger trg_detach_versions_on_share_delete
  after delete on family_shares
  deferrable initially deferred
  for each row
  when (old.status = 'accepted')
  execute function detach_unshared_versions();

drop trigger if exists trg_detach_versions_on_collection_recipe_delete on collection_recipes;
create constraint trigger trg_detach_versions_on_collection_recipe_delete
  after delete on collection_recipes
  deferrable initially deferred
  for each row execute function detach_unshared_versions();

revoke execute on function
  stamp_recipe_version(), flag_recipe_versions(), detach_versions_on_recipe_delete(), detach_unshared_versions()
from public, anon, authenticated;

notify pgrst, 'reload schema';
