import { signedInUserId, supabase } from './supabaseClient'
import { tagUpdatesWithout } from './collectionDelete'
import type { Collection } from '../types'

export async function getCollection(id: string): Promise<Collection | null> {
  const { data, error } = await supabase.from('collections').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

// Familiens samlinger når familyId er satt, ellers den innloggede brukerens
// egne personlige samlinger (family_id NULL, scopet på created_by).
export async function listCollections(familyId: string | null): Promise<Collection[]> {
  if (familyId) {
    const { data, error } = await supabase
      .from('collections')
      .select('*')
      .eq('family_id', familyId)
      .order('name', { ascending: true })
    if (error) throw error
    return data ?? []
  }

  const userId = await signedInUserId()
  if (!userId) return []

  const { data, error } = await supabase
    .from('collections')
    .select('*')
    .is('family_id', null)
    .eq('created_by', userId)
    .order('name', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function listRecipeIdsInCollection(collectionId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('collection_recipes')
    .select('recipe_id')
    .eq('collection_id', collectionId)
  if (error) throw error
  return (data ?? []).map((row) => row.recipe_id)
}

/**
 * Sletter en av gruppens samlinger. Samlinger følger etikettene, så
 * etiketten fjernes fra gruppens oppskrifter også - ellers ville samlingen
 * blitt opprettet igjen neste gang en av dem lagres. Oppskriftene beholdes.
 *
 * Databasen lar bare admin endre alle gruppens oppskrifter. Samlingen
 * slettes til slutt, så et avbrudd underveis kan rettes ved å prøve igjen.
 */
export async function deleteFamilyCollection(collection: Collection): Promise<void> {
  const { data: tagged, error } = await supabase
    .from('recipes')
    .select('id, tags')
    .eq('family_id', collection.family_id)
    .contains('tags', [collection.name])
  if (error) throw error

  for (const { tags, ids } of tagUpdatesWithout(collection.name, tagged ?? [])) {
    const { data: updated, error: updateError } = await supabase
      .from('recipes')
      .update({ tags })
      .in('id', ids)
      .select('id')
    if (updateError) throw updateError
    // Rader man ikke har tilgang til å endre hoppes over uten feilmelding.
    if (updated.length !== ids.length) throw new Error('Kunne ikke fjerne etiketten fra alle oppskriftene.')
  }

  const { data: deleted, error: deleteError } = await supabase
    .from('collections')
    .delete()
    .eq('id', collection.id)
    .select('id')
  if (deleteError) throw deleteError
  if (deleted.length === 0) throw new Error('Kunne ikke slette samlingen.')
}
