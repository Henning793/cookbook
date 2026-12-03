-- Kjør dette i Supabase Dashboard -> SQL Editor -> New query, ETTER de
-- andre migreringene (trenger migration_family_groups.sql,
-- migration_recipe_header_fields.sql og migration_teknikker.sql).
-- Trygt å kjøre på nytt (idempotent).
--
-- Standardretter for nye brukere: når en ny konto opprettes, får den seks
-- eksempeloppskrifter (Middag, Frokost, Lunsj, Vegetar, Dessert, Bakst),
-- så appen ikke føles tom første gang. De er vanlige, personlige
-- oppskrifter som eieren kan endre eller slette fritt, og etikettene
-- oppretter samlingene automatisk (se sync_recipe_tags_to_collections).
--
-- Eksisterende brukere får ingenting: oppskriftene legges kun inn fra en
-- trigger på auth.users ved opprettelse av en NY bruker.
--
-- Ingen nye tabeller, så ingen nye GRANTs trengs.

-- =========================================================================
-- Merke for eksempeloppskrifter
-- =========================================================================

-- true = lagt inn automatisk ved registrering og ikke endret av brukeren
-- siden. Brukes kun til å rydde bort urørte eksempler når brukeren blir
-- med i en gruppe som allerede finnes (se under).
alter table recipes add column if not exists is_sample boolean not null default false;

-- Når brukeren endrer innholdet i en eksempeloppskrift, er den deres egen.
-- Endring av bare family_id (når man oppretter eller blir med i en gruppe)
-- teller ikke.
create or replace function clear_recipe_sample_flag()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.is_sample and (
    new.title is distinct from old.title
    or new.ingredients is distinct from old.ingredients
    or new.steps is distinct from old.steps
    or new.tags is distinct from old.tags
    or new.description is distinct from old.description
    or new.total_minutes is distinct from old.total_minutes
    or new.servings is distinct from old.servings
    or new.image_url is distinct from old.image_url
  ) then
    new.is_sample := false;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_clear_recipe_sample_flag on recipes;
create trigger trg_clear_recipe_sample_flag
  before update on recipes
  for each row execute function clear_recipe_sample_flag();

-- =========================================================================
-- Eksempeloppskriftene
-- =========================================================================

create or replace function add_sample_recipes(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into recipes (owner_id, family_id, is_sample, kind, title, description, total_minutes, servings, tags, ingredients, steps)
  values
  (
    p_user_id, null, true, 'recipe',
    'Spaghetti bolognese',
    'En klassiker hele familien liker. Kjøttsausen kan godt lages dagen før.',
    45, 4, array['Middag'],
    '{"loose": [
      {"amount": 400, "unit": "g", "name": "kjøttdeig"},
      {"amount": 1, "unit": "stk", "name": "løk"},
      {"amount": 2, "unit": "fedd", "name": "hvitløk"},
      {"amount": 2, "unit": "stk", "name": "gulrot"},
      {"amount": 2, "unit": "boks", "name": "hakkede tomater"},
      {"amount": 2, "unit": "ss", "name": "tomatpuré"},
      {"amount": 1, "unit": "ts", "name": "tørket oregano"},
      {"amount": 1, "unit": "ss", "name": "olivenolje"},
      {"amount": 400, "unit": "g", "name": "spaghetti"},
      {"amount": null, "unit": "", "name": "salt og pepper"},
      {"amount": null, "unit": "", "name": "revet parmesan"}
    ], "components": []}'::jsonb,
    '[
      "Finhakk løk og hvitløk, og riv gulroten.",
      "Varm olivenoljen i en stor kjele og brun kjøttdeigen. Ha i løk, hvitløk og gulrot, og stek i 5 minutter.",
      "Rør inn tomatpuré, hakkede tomater og oregano. La sausen småkoke under lokk i 25 minutter. Smak til med salt og pepper.",
      "Kok spaghettien etter anvisningen på pakken.",
      "Server sausen over spaghettien med revet parmesan."
    ]'::jsonb
  ),
  (
    p_user_id, null, true, 'recipe',
    'Ovnsbakt laks med poteter og brokkoli',
    'Alt i ett ildfast fat. Lite oppvask og klart på en halvtime.',
    35, 4, array['Middag'],
    '{"loose": [
      {"amount": 600, "unit": "g", "name": "laksefilet"},
      {"amount": 800, "unit": "g", "name": "småpoteter"},
      {"amount": 1, "unit": "stk", "name": "brokkoli"},
      {"amount": 2, "unit": "ss", "name": "olivenolje"},
      {"amount": 1, "unit": "stk", "name": "sitron"},
      {"amount": null, "unit": "", "name": "salt og pepper"}
    ], "components": [
      {"name": "Rømmedressing", "ingredients": [
        {"amount": 3, "unit": "dl", "name": "lettrømme"},
        {"amount": 1, "unit": "ss", "name": "hakket dill"},
        {"amount": 1, "unit": "ts", "name": "sitronsaft"}
      ]}
    ]}'::jsonb,
    '[
      "Sett ovnen på 200 °C. Del potetene i to.",
      "Vend potetene i halvparten av olivenoljen, salt og pepper, og bak dem i et ildfast fat i 15 minutter.",
      "Del brokkolien i buketter. Legg laksen og brokkolien i fatet, drypp over resten av oljen og krydre.",
      "Bak videre i 15 minutter, til laksen er akkurat gjennomstekt.",
      "Rør sammen rømmedressingen og server med sitronbåter."
    ]'::jsonb
  ),
  (
    p_user_id, null, true, 'recipe',
    'Havregrøt med eple og kanel',
    'Varm og mettende frokost på ti minutter.',
    10, 2, array['Frokost'],
    '{"loose": [
      {"amount": 2, "unit": "dl", "name": "havregryn"},
      {"amount": 4, "unit": "dl", "name": "melk"},
      {"amount": 1, "unit": "klype", "name": "salt"},
      {"amount": 1, "unit": "stk", "name": "eple"},
      {"amount": 1, "unit": "ts", "name": "kanel"},
      {"amount": 1, "unit": "ss", "name": "honning"}
    ], "components": []}'::jsonb,
    '[
      "Ha havregryn, melk og salt i en kjele og kok opp under omrøring.",
      "La grøten småkoke i 5 minutter, til den er tykk og kremet.",
      "Riv eller del eplet i små biter.",
      "Server grøten med eple, kanel og et dryss honning."
    ]'::jsonb
  ),
  (
    p_user_id, null, true, 'recipe',
    'Tomatsuppe med egg',
    'Enkel suppe av hermetiske tomater. Fin til lunsj eller lett middag.',
    30, 4, array['Lunsj', 'Vegetar'],
    '{"loose": [
      {"amount": 1, "unit": "stk", "name": "løk"},
      {"amount": 2, "unit": "fedd", "name": "hvitløk"},
      {"amount": 1, "unit": "ss", "name": "olivenolje"},
      {"amount": 2, "unit": "boks", "name": "hakkede tomater"},
      {"amount": 5, "unit": "dl", "name": "grønnsakbuljong"},
      {"amount": 1, "unit": "dl", "name": "matfløte"},
      {"amount": 4, "unit": "stk", "name": "egg"},
      {"amount": null, "unit": "", "name": "salt og pepper"},
      {"amount": null, "unit": "", "name": "frisk basilikum"}
    ], "components": []}'::jsonb,
    '[
      "Hakk løk og hvitløk, og fres dem myke i olivenolje i en kjele.",
      "Ha i tomater og buljong, og la suppen koke i 15 minutter.",
      "Kok eggene i 9 minutter, avkjøl dem i kaldt vann og del dem i to.",
      "Kjør suppen glatt med en stavmikser, rør inn fløten og smak til med salt og pepper.",
      "Server suppen med eggehalvdeler og basilikum."
    ]'::jsonb
  ),
  (
    p_user_id, null, true, 'recipe',
    'Sjokolademousse',
    'Luftig og rik dessert som lages dagen før eller om morgenen.',
    20, 4, array['Dessert'],
    '{"loose": [
      {"amount": 150, "unit": "g", "name": "mørk sjokolade"},
      {"amount": 3, "unit": "stk", "name": "egg"},
      {"amount": 2, "unit": "ss", "name": "sukker"},
      {"amount": 2, "unit": "dl", "name": "kremfløte"},
      {"amount": 1, "unit": "klype", "name": "salt"}
    ], "components": []}'::jsonb,
    '[
      "Smelt sjokoladen forsiktig over vannbad og la den avkjøles litt.",
      "Skill eggene. Pisk eggeplommene og sukkeret lyst og luftig, og rør inn sjokoladen.",
      "Pisk fløten til krem og vend den inn i sjokoladeblandingen.",
      "Stivpisk eggehvitene med en klype salt og vend dem forsiktig inn.",
      "Fordel moussen i glass og la den stå kaldt i minst 2 timer før servering."
    ]'::jsonb
  ),
  (
    p_user_id, null, true, 'recipe',
    'Sjokoladekake i langpanne',
    'Saftig langpannekake med sjokoladeglasur. Rekker til mange.',
    50, 20, array['Bakst'],
    '{"loose": [], "components": [
      {"name": "Kake", "ingredients": [
        {"amount": 4, "unit": "stk", "name": "egg"},
        {"amount": 4, "unit": "dl", "name": "sukker"},
        {"amount": 200, "unit": "g", "name": "smør"},
        {"amount": 2, "unit": "dl", "name": "melk"},
        {"amount": 5, "unit": "dl", "name": "hvetemel"},
        {"amount": 4, "unit": "ss", "name": "kakao"},
        {"amount": 2, "unit": "ts", "name": "bakepulver"},
        {"amount": 2, "unit": "ts", "name": "vaniljesukker"}
      ]},
      {"name": "Glasur", "ingredients": [
        {"amount": 75, "unit": "g", "name": "smør"},
        {"amount": 4, "unit": "dl", "name": "melis"},
        {"amount": 2, "unit": "ss", "name": "kakao"},
        {"amount": 0.5, "unit": "dl", "name": "kaffe"},
        {"amount": null, "unit": "", "name": "kokosmasse til pynt"}
      ]}
    ]}'::jsonb,
    '[
      "Sett ovnen på 180 °C og kle en langpanne (ca. 30 x 40 cm) med bakepapir.",
      "Smelt smøret og la det avkjøles litt. Pisk egg og sukker til eggedosis.",
      "Rør smør og melk inn i eggedosisen. Bland de tørre ingrediensene og sikt dem inn.",
      "Hell røren i langpannen og stek kaken midt i ovnen i 20 minutter. La den avkjøles.",
      "Smelt smøret til glasuren, rør inn melis, kakao og kaffe, og smør glasuren over den kalde kaken. Dryss over kokos."
    ]'::jsonb
  );
end;
$$;

-- Kun triggeren under skal kunne legge inn eksempler - ingen skal kunne
-- kalle funksjonen via API-et og legge oppskrifter i en annen brukers konto.
revoke execute on function add_sample_recipes(uuid) from public, anon, authenticated;

-- =========================================================================
-- Trigger: ny bruker får eksempeloppskriftene
-- =========================================================================

create or replace function add_sample_recipes_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform add_sample_recipes(new.id);
  return new;
exception when others then
  -- Registreringen skal aldri feile fordi eksemplene ikke kunne legges inn.
  raise warning 'Kunne ikke legge inn eksempeloppskrifter for %: %', new.id, sqlerrm;
  return new;
end;
$$;

revoke execute on function add_sample_recipes_for_new_user() from public, anon, authenticated;

drop trigger if exists trg_add_sample_recipes_for_new_user on auth.users;
create trigger trg_add_sample_recipes_for_new_user
  after insert on auth.users
  for each row execute function add_sample_recipes_for_new_user();

-- =========================================================================
-- Blir med i en gruppe som finnes: fjern urørte eksempler
-- =========================================================================

-- Personlige oppskrifter blir med inn i gruppen man blir medlem av (se
-- join_family_by_invite / join_family_by_code). For eksemplene ville det
-- gitt gruppen en ny kopi av de samme seks rettene for hvert nytt medlem.
-- Gruppen har allerede innhold, så eksempler brukeren ikke har endret og
-- ikke har lagt i ukesmenyen slettes i stedet. Den som oppretter en gruppe
-- (role 'admin') beholder sine, og de blir gruppens.
create or replace function discard_sample_recipes_on_join()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role = 'member' then
    delete from recipes r
    where r.owner_id = new.user_id
      and r.family_id is null
      and r.is_sample
      and not exists (select 1 from menu_days md where md.recipe_id = r.id)
      and not exists (
        select 1 from menu_days md, jsonb_array_elements(md.extra_dishes) d
        where d->>'recipe_id' = r.id::text
      );
  end if;
  return new;
end;
$$;

revoke execute on function discard_sample_recipes_on_join() from public, anon, authenticated;

drop trigger if exists trg_discard_sample_recipes_on_join on family_members;
create trigger trg_discard_sample_recipes_on_join
  after insert on family_members
  for each row execute function discard_sample_recipes_on_join();
