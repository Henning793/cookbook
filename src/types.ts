export interface IngredientItem {
  amount: number | null
  unit: string
  name: string
}

// En komponent er en navngitt gruppe ingredienser i en oppskrift, f.eks.
// "Marinade" eller "Saus". Ingen nøsting, og ingen egne steg.
export interface RecipeComponent {
  name: string
  ingredients: IngredientItem[]
}

// Lagres som jsonb i recipes.ingredients. Eldre rader er en flat liste med
// overskriftsrader (isHeading) og tolkes av normalizeIngredients ved lesing.
export interface RecipeIngredients {
  loose: IngredientItem[]
  components: RecipeComponent[]
}

// En teknikk (f.eks. sous-vide) lagres som en oppskrift med kind 'technique'.
// Den vises i sin egen liste og holdes utenfor samlinger og ukesmeny.
export type RecipeKind = 'recipe' | 'technique'

// Innholdet en gruppe kan ha sin egen versjon av (se RecipeVersionRow).
export interface RecipeContentFields {
  title: string
  description?: string | null
  ingredients: RecipeIngredients
  steps: string[]
  image_url: string | null
  tags: string[]
  servings?: number | null
}

// En rad i recipe_versions: gruppens egen versjon av en oppskrift som er delt
// med den. Lagt til av migration_gruppeversjoner.sql.
export interface RecipeVersionRow extends RecipeContentFields {
  recipe_id: string
  family_id: string
  original_changed: boolean
}

export interface Recipe {
  id: string
  created_at: string
  title: string
  ingredients: RecipeIngredients
  steps: string[]
  image_url: string | null
  owner_id: string
  // NULL = personlig oppskrift, ikke tilknyttet noen familie. Kun synlig
  // og redigerbar for owner_id selv, uavhengig av om eieren senere blir
  // medlem av en familie eller ikke - se canEditRecipe/isSharedIn.
  family_id: string | null
  tags: string[]
  kind: RecipeKind
  // Lagt til av migration_recipe_header_fields.sql (Task 7). Frem til den
  // migreringen er kjørt finnes ikke kolonnene i databasen, så disse er alltid undefined.
  description?: string | null
  total_minutes?: number | null
  servings?: number | null
  // Satt når gruppen har sin egen versjon av en delt oppskrift. Feltene over
  // er da gruppens, og originalen ligger her.
  groupVersion?: { original: RecipeContentFields; originalChanged: boolean }
}

export interface Profile {
  id: string
  display_name: string
}

export type FamilyRole = 'admin' | 'member'

export interface Family {
  id: string
  name: string
  invite_code: string
  created_at: string
}

export interface FamilyMember {
  family_id: string
  user_id: string
  role: FamilyRole
  joined_at: string
}

export interface Collection {
  id: string
  // NULL = personlig samling (ingen familie), scopet på created_by i
  // stedet for family_id - se sync_recipe_tags_to_collections.
  family_id: string | null
  name: string
  created_at: string
  created_by: string | null
}

export type MenuEntryType = 'recipe' | 'freetext'

export interface MenuDay {
  id: string
  family_id: string | null
  owner_id: string
  // Lagt til av migration_ukesmeny_flere_uker.sql: mandagen i uken ('YYYY-MM-DD').
  week_start?: string
  weekday: number
  entry_type: MenuEntryType | null
  recipe_id: string | null
  freetext: string | null
  // Lagt til av migration_ukesmeny_porsjoner.sql. NULL (eller undefined før
  // migreringen er kjørt) = oppskriftens eget antall porsjoner.
  servings?: number | null
  // Lagt til av migration_ukesmeny_flere_retter.sql: retter i tillegg til
  // hovedretten (recipe_id). Undefined før migreringen er kjørt.
  extra_dishes?: MenuExtraDish[] | null
  // Lagt til av migration_ukesmeny_hovedrett_porsjoner.sql: eget antall for
  // hovedretten. NULL (eller undefined før migreringen) = følger dagen.
  main_servings?: number | null
  updated_at: string
}

// En ekstra rett på en dag i ukesmenyen: en oppskrift eller fritekst
// (f.eks. «Salat»). servings = null betyr at retten følger dagens antall.
export interface MenuExtraDish {
  recipe_id: string | null
  freetext?: string | null
  servings: number | null
}

export type ShareType = 'recipe' | 'collection' | 'whole_family'
export type ShareStatus = 'pending' | 'accepted' | 'rejected' | 'revoked'

export interface FamilyShare {
  id: string
  from_family_id: string
  to_family_id: string
  share_type: ShareType
  recipe_id: string | null
  collection_id: string | null
  status: ShareStatus
  created_at: string
  responded_at: string | null
}

export interface FamilyInvitePreview {
  family_id: string
  family_name: string
  invited_by: string | null
  member_count: number
  already_member: boolean
  // Satt når man allerede er medlem av en annen familie enn den man inviteres til.
  current_family_name: string | null
}

export interface ShareLinkPreview {
  share_type: ShareType
  recipe_id: string | null
  collection_id: string | null
  title: string | null
  from_family_name: string
  shared_by: string | null
  has_family: boolean
  own_family: boolean
}
