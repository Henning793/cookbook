import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exactRecipe, freetextFromQuery } from './pickerSearch.ts'

test('fritekst får stor forbokstav og ryddige mellomrom', () => {
  assert.equal(freetextFromQuery('pølser i lompe'), 'Pølser i lompe')
  assert.equal(freetextFromQuery('  ærter   og  gulrot '), 'Ærter og gulrot')
  assert.equal(freetextFromQuery('Takeaway'), 'Takeaway')
})

test('tomt felt gir ingen fritekst', () => {
  assert.equal(freetextFromQuery(''), null)
  assert.equal(freetextFromQuery('   '), null)
})

test('Enter velger oppskriften som heter nøyaktig det man skrev', () => {
  const recipes = [{ title: 'Taco' }, { title: 'Pasta carbonara' }]
  assert.equal(exactRecipe('taco', recipes), recipes[0])
  assert.equal(exactRecipe(' TACO ', recipes), recipes[0])
  assert.equal(exactRecipe('pasta  carbonara', recipes), recipes[1])
})

test('delvis treff eller tomt felt gir ingen oppskrift', () => {
  const recipes = [{ title: 'Taco' }]
  assert.equal(exactRecipe('ta', recipes), undefined)
  assert.equal(exactRecipe('Tacokrydder', recipes), undefined)
  assert.equal(exactRecipe('', recipes), undefined)
})
