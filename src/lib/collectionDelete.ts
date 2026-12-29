interface TaggedRecipe {
  id: string
  tags: string[] | null
}

/**
 * Hvilke etiketter oppskriftene skal ha igjen når én etikett fjernes.
 * Oppskrifter som ender med de samme etikettene slås sammen, slik at de kan
 * lagres i én oppdatering.
 */
export function tagUpdatesWithout(tag: string, recipes: TaggedRecipe[]): { tags: string[]; ids: string[] }[] {
  const updates = new Map<string, { tags: string[]; ids: string[] }>()
  for (const recipe of recipes) {
    if (!recipe.tags?.includes(tag)) continue
    const tags = recipe.tags.filter((other) => other !== tag)
    const key = JSON.stringify(tags)
    const update = updates.get(key)
    if (update) update.ids.push(recipe.id)
    else updates.set(key, { tags, ids: [recipe.id] })
  }
  return [...updates.values()]
}
