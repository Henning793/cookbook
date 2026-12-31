import type { Recipe, RecipeContentFields, RecipeVersionRow } from '../types'

/** Oppskriften med gruppens eget innhold. Id, eier, gruppe og type er originalens. */
export function withGroupVersion(recipe: Recipe, version: RecipeVersionRow): Recipe {
  return {
    ...recipe,
    ...contentOf(version),
    groupVersion: { original: contentOf(recipe), originalChanged: version.original_changed },
  }
}

/** Oppskriften slik avsenderen har den, uten gruppens endringer. */
export function originalOf(recipe: Recipe): Recipe {
  if (!recipe.groupVersion) return recipe
  const { groupVersion, ...rest } = recipe
  return { ...rest, ...groupVersion.original }
}

/**
 * Legger gruppens versjoner over oppskriftene den har fått delt. Den som eier
 * originalen ser og endrer alltid originalen selv.
 */
export function applyGroupVersions(recipes: Recipe[], versions: RecipeVersionRow[], userId: string | null): Recipe[] {
  if (versions.length === 0) return recipes
  const byRecipe = new Map(versions.map((version) => [version.recipe_id, version]))
  return recipes.map((recipe) => {
    const version = byRecipe.get(recipe.id)
    return version && recipe.owner_id !== userId ? withGroupVersion(recipe, version) : recipe
  })
}

/** Tabellen finnes ikke før migration_gruppeversjoner.sql er kjørt. */
export function isMissingTable(error: { code?: string } | null): boolean {
  return error?.code === 'PGRST205' || error?.code === '42P01'
}

function contentOf(source: RecipeContentFields): RecipeContentFields {
  return {
    title: source.title,
    description: source.description,
    ingredients: source.ingredients,
    steps: source.steps,
    image_url: source.image_url,
    tags: source.tags,
    servings: source.servings,
  }
}
