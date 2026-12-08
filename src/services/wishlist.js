import {
  collection,
  doc,
  getDocFromServer,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import { CardFactory } from '../factories/CardFactory.js'
import { WishlistEntry } from '../models/WishlistEntry.js'
import { serializeNewInventoryEntry } from './collection.js'
import { db } from './firestore.js'

/** @typedef {{ id: string, entry: WishlistEntry }} WishlistRecord */

/** The selected printing is already on this account's wishlist. */
export class WishlistEntryExistsError extends Error {}

/** The saved wishlist quantity cannot cover this purchase. */
export class WishlistPurchaseConflictError extends Error {}

function wishlistCollection(userId) {
  if (typeof userId !== 'string' || !userId.trim() || userId.includes('/')) {
    throw new TypeError('A valid user ID is required.')
  }
  return collection(db, 'users', userId, 'wishlist')
}

function previousWishlistCollection(userId) {
  return collection(db, 'users', userId, 'wishlistEntries')
}

/**
 * Moves a saved entry to the renamed collection without overwriting a current entry.
 * @param {import('firebase/firestore').DocumentReference} previousRef Original entry reference.
 * @param {import('firebase/firestore').DocumentReference} currentRef Renamed entry reference.
 */
async function moveWishlistEntry(previousRef, currentRef) {
  try {
    await runTransaction(db, async (transaction) => {
      const previous = await transaction.get(previousRef)
      if (!previous.exists()) return

      const current = await transaction.get(currentRef)
      if (current.exists()) return

      transaction.set(currentRef, previous.data())
      transaction.delete(previousRef)
    })
  } catch (error) {
    // Another tab can move the entry before Firestore evaluates this transaction's rules.
    if (error.code !== 'permission-denied' || (await getDocFromServer(previousRef)).exists()) {
      throw error
    }
  }
}

/**
 * Moves entries saved before the rename, then loads wanted printings newest first.
 * @param {string} userId Firebase Authentication UID.
 * @returns {Promise<WishlistRecord[]>}
 */
export async function getWishlistEntries(userId) {
  const current = wishlistCollection(userId)
  const previous = await getDocs(previousWishlistCollection(userId))
  await Promise.all(
    previous.docs.map((entry) => moveWishlistEntry(entry.ref, doc(current, entry.id))),
  )

  const snapshot = await getDocs(query(current, orderBy('createdAt', 'desc')))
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
  const previousRef = doc(previousWishlistCollection(userId), card.scryfallId)

  await runTransaction(db, async (transaction) => {
    const [existing, previous] = await Promise.all([
      transaction.get(reference),
      transaction.get(previousRef),
    ])
    if (existing.exists() || previous.exists()) {
      throw new WishlistEntryExistsError('This printing is already wanted.')
    }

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
 * Adds bought copies to inventory and reduces the wanted quantity in one transaction.
 * @param {string} userId Firebase Authentication UID.
 * @param {string} purchaseId Inventory document ID reused when retrying this purchase.
 * @param {import('../models/Inventory.js').Inventory} entry Printing and ownership details.
 */
export async function buyWishlistEntry(userId, purchaseId, entry) {
  const data = serializeNewInventoryEntry(entry)
  const printingId = data.card.scryfallId
  const wishlistRef = doc(wishlistCollection(userId), printingId)
  const previousRef = doc(previousWishlistCollection(userId), printingId)
  const inventoryRef = doc(db, 'users', userId, 'inventory', purchaseId)

  await runTransaction(db, async (transaction) => {
    if ((await transaction.get(inventoryRef)).exists()) return

    const wanted = await transaction.get(wishlistRef)
    const desiredQuantity = wanted.data()?.desiredQuantity
    if (!Number.isSafeInteger(desiredQuantity) || desiredQuantity < data.quantity) {
      throw new WishlistPurchaseConflictError(
        'The wanted quantity changed. Reopen the purchase to try again.',
      )
    }

    transaction.set(inventoryRef, data)
    const remaining = desiredQuantity - data.quantity
    if (remaining > 0) {
      transaction.update(wishlistRef, { desiredQuantity: remaining, updatedAt: serverTimestamp() })
    } else {
      transaction.delete(wishlistRef)
      transaction.delete(previousRef)
    }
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
  const currentRef = doc(wishlistCollection(userId), printingId)
  const previousRef = doc(previousWishlistCollection(userId), printingId)
  const batch = writeBatch(db)
  batch.delete(currentRef)
  batch.delete(previousRef)
  await batch.commit()
}
