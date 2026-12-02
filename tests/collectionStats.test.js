import assert from 'node:assert/strict'
import test from 'node:test'
import { summarizeCollection } from '../src/models/collectionStats.js'

test('collection stats count printing groups and sum all copies by rarity', () => {
  const printings = new Map([
    ['first', { card: { rarity: 'Rare' }, copies: 11 }],
    ['second', { card: { rarity: 'rare' }, copies: 2 }],
    ['third', { card: { rarity: 'common' }, copies: 5 }],
    ['legacy', { card: { rarity: '' }, copies: 1 }],
  ])

  assert.deepEqual(summarizeCollection(printings.values()), {
    printings: 4,
    copies: 19,
    rarityCounts: [
      { label: 'Common', copies: 5 },
      { label: 'Rare', copies: 13 },
      { label: 'Other', copies: 1 },
    ],
  })
})
