import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { CardFactory } from '../factories/CardFactory.js'
import { WishlistEntry } from '../models/WishlistEntry.js'
import { db } from './firestore.js'

/** @typedef {{ id: string, entry: WishlistEntry }} WishlistRecord */

/** The selected printing is already on this account's wishlist. */
export class WishlistEntryExistsError extends Error {}

function wishlistCollection(userId) {
  if (typeof userId !== 'string' || !userId.trim() || userId.includes('/')) {
    throw new TypeError('A valid user ID is required.')
  }
  return collection(db, 'users', userId, 'wishlistEntries')
}

/**
 * Loads an account's wanted printings, newest first.
 * @param {string} userId Firebase Authentication UID.
 * @returns {Promise<WishlistRecord[]>}
 */
export async function getWishlistEntries(userId) {
  const snapshot = await getDocs(query(wishlistCollection(userId), orderBy('createdAt', 'desc')))
  return snapshot.docs.map((document) => {
    const { card, desiredQuantity } = document.data()
    return {
      id: document.id,
      entry: new WishlistEntry(CardFactory.fromStoredData(card), desiredQuantity),
    }
  })
}

/**
 * Saves one entry per printing. Concurrent adds cannot overwrite an existing quantity.
 * @param {string} userId Firebase Authentication UID.
 * @param {WishlistEntry} entry Wanted printing and quantity.
 * @returns {Promise<void>}
 * @throws {WishlistEntryExistsError} If the printing is already on the wishlist.
 */
export async function addWishlistEntry(userId, entry) {
  const { card, desiredQuantity } = new WishlistEntry(entry.card, entry.desiredQuantity)
  const reference = doc(wishlistCollection(userId), card.scryfallId)

  await runTransaction(db, async (transaction) => {
    const existing = await transaction.get(reference)
    if (existing.exists()) throw new WishlistEntryExistsError('This printing is already wanted.')

    transaction.set(reference, {
      card: CardFactory.toStoredData(card),
      desiredQuantity,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  })
}

/**
 * Changes only the wanted quantity of a saved printing.
 * @param {string} userId Firebase Authentication UID.
 * @param {WishlistEntry} entry Wanted printing and its updated quantity.
 * @returns {Promise<void>}
 */
export async function updateWishlistEntry(userId, entry) {
  const { card, desiredQuantity } = new WishlistEntry(entry.card, entry.desiredQuantity)
  await updateDoc(doc(wishlistCollection(userId), card.scryfallId), {
    desiredQuantity,
    updatedAt: serverTimestamp(),
  })
}

/**
 * Removes a wanted printing from the account's wishlist.
 * @param {string} userId Firebase Authentication UID.
 * @param {string} printingId Scryfall printing ID and wishlist document ID.
 * @returns {Promise<void>}
 */
export async function removeWishlistEntry(userId, printingId) {
  if (typeof printingId !== 'string' || !printingId.trim() || printingId.includes('/')) {
    throw new TypeError('A valid printing ID is required.')
  }
  await deleteDoc(doc(wishlistCollection(userId), printingId))
}
