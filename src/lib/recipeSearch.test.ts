import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findMatch, searchRecipes } from './recipeSearch.ts'
import type { Recipe } from '../types.ts'

function recipe(title: string, ingredientNames: string[] = [], steps: string[] = []): Recipe {
  return {
    id: title,
    created_at: '',
    title,
    ingredients: {
      loose: ingredientNames.map((name) => ({ name, amount: null, unit: '' })),
      components: [],
    },
    steps,
    image_url: null,
    owner_id: 'u1',
    family_id: null,
    tags: [],
    kind: 'recipe',
    servings: 4,
  } as unknown as Recipe
}

test('tittel er søkbar', () => {
  const match = findMatch(recipe('Laksecurry med nudler'), 'laks')
  assert.equal(match?.field, 'title')
  assert.equal(match?.index, 0)
})

test('rekkefølge: tittel, så ingrediens, så steg', () => {
  const results = searchRecipes(
    [
      recipe('Fiskesuppe', [], ['Legg laksen i gryta']),
      recipe('Thai-porchetta', ['Flaksalt']),
      recipe('Pasta', ['Røkt laks']),
      recipe('Laksecurry med nudler'),
      recipe('Kylling'),
    ],
    'laks'
  )
  assert.deepEqual(
    results.map((r) => r.recipe.title),
    ['Laksecurry med nudler', 'Pasta', 'Thai-porchetta', 'Fiskesuppe']
  )
  assert.deepEqual(
    results.map((r) => r.match.field),
    ['title', 'ingredient', 'ingredient', 'step']
  )
})

test('treff på starten av et ord vinner over treff midt i et ord', () => {
  const match = findMatch(recipe('Middag', ['Flaksalt', 'Laksefilet']), 'laks')
  assert.equal(match?.text, 'Laksefilet')
  assert.equal(match?.wordStart, true)
})

test('alfabetisk innenfor samme gruppe', () => {
  const results = searchRecipes([recipe('Ørret og laks'), recipe('Laks i ovn'), recipe('Grillet laks')], 'laks')
  assert.deepEqual(
    results.map((r) => r.recipe.title),
    ['Grillet laks', 'Laks i ovn', 'Ørret og laks']
  )
})

test('mellomrom etter: ordet må slutte der', () => {
  const recipes = [
    recipe('Thai-porchetta', ['Flaksalt']),
    recipe('Laksecurry med nudler'),
    recipe('Pasta', ['Røkt laks']),
    recipe('Fjellmiddag', ['Villaks']),
    recipe('Elvemiddag', ['Villaksen']),
    recipe('Fiskesuppe', [], ['Legg laks i gryta.']),
  ]
  assert.deepEqual(
    searchRecipes(recipes, 'laks ').map((r) => r.recipe.title),
    ['Pasta', 'Fjellmiddag', 'Fiskesuppe']
  )
  assert.equal(searchRecipes(recipes, 'laks').length, 6)
})

test('mellomrom foran: ordet må starte der', () => {
  const recipes = [recipe('Laksecurry'), recipe('Middag', ['Villaks']), recipe('Thai', ['Flaksalt'])]
  assert.deepEqual(
    searchRecipes(recipes, ' laks').map((r) => r.recipe.title),
    ['Laksecurry']
  )
})

test('ordslutt finner ordet selv om det også står midt i et annet ord', () => {
  const match = findMatch(recipe('Middag', ['Flaksalt og laks']), 'laks', [], {
    mustStartWord: false,
    mustEndWord: true,
  })
  assert.equal(match?.index, 12)
})
