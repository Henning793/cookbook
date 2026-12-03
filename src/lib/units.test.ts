import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatAmountUnit, unitLabel, UNITS } from './units.ts'
import { formatScaledAmount } from './recipeIngredients.ts'

test('norsk viser enhetene uendret', () => {
  for (const unit of [...UNITS, 'fedd', 'neve', 'stjerne']) assert.equal(unitLabel(unit, 2, 'nb'), unit)
  assert.equal(formatAmountUnit(1.5, 'ss', 'nb'), '1,5 ss')
})

test('engelsk oversetter standardenhetene', () => {
  assert.equal(unitLabel('ss', 2, 'en'), 'tbsp')
  assert.equal(unitLabel('ts', 1, 'en'), 'tsp')
  assert.equal(unitLabel('dl', 3, 'en'), 'dl')
  assert.equal(unitLabel('g', 3, 'en'), 'g')
  assert.equal(formatAmountUnit(1.5, 'ss', 'en'), '1.5 tbsp')
})

test('engelsk bruker entall og flertall ut fra mengden', () => {
  assert.equal(formatAmountUnit(1, 'fedd', 'en'), '1 clove')
  assert.equal(formatAmountUnit(3, 'fedd', 'en'), '3 cloves')
  assert.equal(formatAmountUnit(0.5, 'boks', 'en'), '0.5 can')
  assert.equal(formatAmountUnit(2, 'klype', 'en'), '2 pinches')
  assert.equal(formatAmountUnit(2, 'stk', 'en'), '2 pcs')
  assert.equal(unitLabel('neve', null, 'en'), 'handful')
})

test('store bokstaver og punktum godtas, egne enheter vises som de er', () => {
  assert.equal(unitLabel('Ss.', 2, 'en'), 'tbsp')
  assert.equal(unitLabel('stjerne', 2, 'en'), 'stjerne')
  assert.equal(formatAmountUnit(null, 'stjerne', 'en'), 'stjerne')
})

test('skalert mengde får riktig flertall (testene kjører på norsk)', () => {
  assert.equal(formatScaledAmount({ amount: 1, unit: 'fedd', name: 'hvitløk' }, 2), '2 fedd')
  assert.equal(formatScaledAmount({ amount: null, unit: 'ss', name: 'salt' }, 2), '')
})
