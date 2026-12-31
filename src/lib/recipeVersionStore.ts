import { supabase } from './supabaseClient'
import type { RecipeFormValues } from '../components/RecipeForm'

/** Lagrer gruppens egen versjon av en delt oppskrift. Originalen endres ikke. */
export async function saveGroupVersion(recipeId: string, familyId: string, values: RecipeFormValues): Promise<void> {
  const { error } = await supabase
    .from('recipe_versions')
    .upsert({ recipe_id: recipeId, family_id: familyId, ...values }, { onConflict: 'recipe_id,family_id' })
  if (error) throw error
}

/** Fjerner gruppens versjon, så alle i gruppen ser originalen igjen. */
export async function resetGroupVersion(recipeId: string, familyId: string): Promise<void> {
  const { error } = await supabase
    .from('recipe_versions')
    .delete()
    .eq('recipe_id', recipeId)
    .eq('family_id', familyId)
  if (error) throw error
}

/** Beholder gruppens versjon og fjerner beskjeden om at originalen er endret. */
export async function keepGroupVersion(recipeId: string, familyId: string): Promise<void> {
  const { error } = await supabase
    .from('recipe_versions')
    .update({ original_changed: false })
    .eq('recipe_id', recipeId)
    .eq('family_id', familyId)
  if (error) throw error
}
