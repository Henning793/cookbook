import { allIngredients, stepDisplayText } from './recipeIngredients.ts'
import type { Recipe } from '../types.ts'

// Ren modul slik at den kan enhetstestes med node --test.

export type MatchField = 'title' | 'ingredient' | 'step'

export interface SearchMatch {
  field: MatchField
  text: string
  index: number
  // Treffet starter på et ord (f.eks. «Laks» i «Laksecurry»), ikke midt i («Flaksalt»).
  wordStart: boolean
}

const FIELD_RANK: Record<MatchField, number> = { title: 0, ingredient: 1, step: 2 }

function isWordStart(text: string, index: number) {
  return index === 0 || !/[\p{L}\p{N}]/u.test(text[index - 1])
}

// Beste forekomst i én tekst: helst på starten av et ord, ellers første forekomst.
function bestIndex(text: string, lowerQuery: string): { index: number; wordStart: boolean } | null {
  const lower = text.toLowerCase()
  let first = -1
  let index = lower.indexOf(lowerQuery)
  while (index !== -1) {
    if (isWordStart(text, index)) return { index, wordStart: true }
    if (first === -1) first = index
    index = lower.indexOf(lowerQuery, index + 1)
  }
  return first === -1 ? null : { index: first, wordStart: false }
}

function bestIn(field: MatchField, texts: string[], lowerQuery: string): SearchMatch | null {
  let fallback: SearchMatch | null = null
  for (const text of texts) {
    const found = bestIndex(text, lowerQuery)
    if (!found) continue
    const match = { field, text, ...found }
    if (found.wordStart) return match
    fallback ??= match
  }
  return fallback
}

// Finner treffet i den viktigste delen av oppskriften: tittel, så ingredienser, så steg.
export function findMatch(recipe: Recipe, query: string, techniques: Recipe[] = []): SearchMatch | null {
  const lowerQuery = query.toLowerCase()
  if (lowerQuery === '') return null
  return (
    bestIn('title', [recipe.title], lowerQuery) ??
    bestIn(
      'ingredient',
      allIngredients(recipe.ingredients).map((ingredient) => ingredient.name),
      lowerQuery
    ) ??
    bestIn(
      'step',
      recipe.steps.map((step) => stepDisplayText(step, recipe.ingredients, techniques)),
      lowerQuery
    )
  )
}

// Treff på tittel først, så ingrediens, så steg. Innenfor hver gruppe kommer treff på
// starten av et ord før treff midt i et ord, og ellers alfabetisk.
export function compareMatches(
  a: { recipe: Recipe; match: SearchMatch },
  b: { recipe: Recipe; match: SearchMatch }
) {
  return (
    FIELD_RANK[a.match.field] - FIELD_RANK[b.match.field] ||
    Number(b.match.wordStart) - Number(a.match.wordStart) ||
    a.recipe.title.localeCompare(b.recipe.title, 'nb-NO')
  )
}

export function searchRecipes(recipes: Recipe[], query: string, techniques: Recipe[] = []) {
  return recipes
    .map((recipe) => ({ recipe, match: findMatch(recipe, query, techniques) }))
    .filter((entry): entry is { recipe: Recipe; match: SearchMatch } => entry.match !== null)
    .sort(compareMatches)
}
