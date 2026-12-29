-- Kjør dette i Supabase Dashboard -> SQL Editor -> New query, ETTER
-- migration_family_groups.sql. Trygt å kjøre på nytt (idempotent).

-- Admin i en gruppe kan endre og slette alle oppskrifter og teknikker som
-- tilhører gruppen. Andre medlemmer kan fortsatt bare endre sine egne.
-- Reglene kommer i tillegg til "Innloggede kan endre/slette egne
-- oppskrifter", som er uendret (en rad er tillatt når minst én regel slår til).
-- Oppskrifter delt inn fra en annen gruppe har den gruppens family_id, og er
-- derfor ikke omfattet.
--
-- Mirrors canEditRecipe in src/lib/recipePermissions.ts — keep both in sync.
drop policy if exists "Gruppeadmin kan endre gruppens oppskrifter" on recipes;
create policy "Gruppeadmin kan endre gruppens oppskrifter"
  on recipes for update
  to authenticated
  using (
    family_id in (select family_id from family_members where user_id = auth.uid() and role = 'admin')
  )
  with check (
    family_id in (select family_id from family_members where user_id = auth.uid() and role = 'admin')
  );

drop policy if exists "Gruppeadmin kan slette gruppens oppskrifter" on recipes;
create policy "Gruppeadmin kan slette gruppens oppskrifter"
  on recipes for delete
  to authenticated
  using (
    family_id in (select family_id from family_members where user_id = auth.uid() and role = 'admin')
  );
