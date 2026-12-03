import assert from 'node:assert/strict'
import test from 'node:test'
import { CardFactory } from '../src/factories/CardFactory.js'
import { WishlistEntry } from '../src/models/WishlistEntry.js'

const printing = CardFactory.fromStoredData({
  scryfallId: 'example-printing',
  name: 'Example card',
  setCode: 'TST',
  setName: 'Test set',
  collectorNumber: '12',
  finishes: ['nonfoil'],
})

test('a wishlist entry records a printing and wanted copies independently of inventory', () => {
  const entry = new WishlistEntry(printing, 3)
  assert.equal(entry.desiredQuantity, 3)
  assert.equal(entry.card.scryfallId, printing.scryfallId)
  assert.notEqual(entry.card.finishes, printing.finishes)
  assert.equal(entry.quantity, undefined)
})

test('wishlist entries require a card printing and a positive whole number', () => {
  assert.throws(() => new WishlistEntry({ ...printing }, 1), /Choose a card printing/)
  for (const quantity of [undefined, '1', 0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => new WishlistEntry(printing, quantity), /whole number of copies/)
  }
})
