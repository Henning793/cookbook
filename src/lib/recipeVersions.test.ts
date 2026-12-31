import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyGroupVersions, isMissingTable, originalOf } from './recipeVersions.ts'
import type { Recipe, RecipeVersionRow } from '../types.ts'

const recipe: Recipe = {
  id: 'r1',
  created_at: '2026-01-01T00:00:00Z',
  title: 'Taco',
  description: 'Original',
  ingredients: { loose: [], components: [] },
  steps: ['Stek'],
  image_url: null,
  owner_id: 'sender',
  family_id: 'family-a',
  tags: ['Middag'],
  kind: 'recipe',
  total_minutes: 30,
  servings: 4,
}

const version: RecipeVersionRow = {
  recipe_id: 'r1',
  family_id: 'family-b',
  title: 'Vår taco',
  description: null,
  ingredients: { loose: [{ amount: 1, unit: 'stk', name: 'Lime' }], components: [] },
  steps: ['Stek', 'Server'],
  image_url: null,
  tags: ['Fredag'],
  servings: 2,
  original_changed: true,
}

test('gruppens versjon erstatter originalen uten å bli en ekstra oppskrift', () => {
  const other = { ...recipe, id: 'r2' }
  const [mine, untouched, ...rest] = applyGroupVersions([recipe, other], [version], 'me')
  assert.equal(rest.length, 0)
  assert.equal(untouched, other)
  assert.equal(mine.id, 'r1')
  assert.equal(mine.owner_id, 'sender')
  assert.equal(mine.family_id, 'family-a')
  assert.equal(mine.title, 'Vår taco')
  assert.equal(mine.description, null)
  assert.equal(mine.servings, 2)
  assert.equal(mine.total_minutes, 30)
  assert.equal(mine.groupVersion?.originalChanged, true)
})

test('originalOf gir tilbake avsenderens oppskrift', () => {
  const [mine] = applyGroupVersions([recipe], [version], 'me')
  assert.deepEqual(originalOf(mine), recipe)
  assert.equal(originalOf(recipe), recipe)
})

test('eieren av originalen ser alltid originalen', () => {
  assert.equal(applyGroupVersions([recipe], [version], 'sender')[0], recipe)
})

test('bare manglende tabell regnes som at migreringen ikke er kjørt', () => {
  assert.equal(isMissingTable({ code: 'PGRST205' }), true)
  assert.equal(isMissingTable({ code: '42501' }), false)
  assert.equal(isMissingTable(null), false)
})
