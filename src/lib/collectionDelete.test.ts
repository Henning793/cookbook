import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tagUpdatesWithout } from './collectionDelete.ts'

test('fjerner bare etiketten til samlingen og beholder resten i rekkefølge', () => {
  assert.deepEqual(tagUpdatesWithout('Kaker', [{ id: 'a', tags: ['Bakst', 'Kaker', 'Dessert'] }]), [
    { tags: ['Bakst', 'Dessert'], ids: ['a'] },
  ])
})

test('slår sammen oppskrifter som ender med de samme etikettene', () => {
  assert.deepEqual(
    tagUpdatesWithout('Kaker', [
      { id: 'a', tags: ['Kaker'] },
      { id: 'b', tags: ['Bakst', 'Kaker'] },
      { id: 'c', tags: ['Kaker'] },
    ]),
    [
      { tags: [], ids: ['a', 'c'] },
      { tags: ['Bakst'], ids: ['b'] },
    ]
  )
})

test('rører ikke oppskrifter uten etiketten', () => {
  assert.deepEqual(
    tagUpdatesWithout('Kaker', [
      { id: 'a', tags: ['Småkaker'] },
      { id: 'b', tags: null },
      { id: 'c', tags: [] },
    ]),
    []
  )
})
