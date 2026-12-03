import { Card } from './Card.js'

/** A specific printing and the number of copies the collector wants. */
export class WishlistEntry {
  /**
   * @param {Card} card Desired card printing.
   * @param {number} desiredQuantity Positive whole number of wanted copies.
   * @throws {TypeError} If the printing or quantity is invalid.
   */
  constructor(card, desiredQuantity) {
    if (!(card instanceof Card)) throw new TypeError('Choose a card printing.')
    if (!Number.isSafeInteger(desiredQuantity) || desiredQuantity < 1) {
      throw new TypeError('Enter a whole number of copies, at least 1.')
    }

    this.card = new Card(card)
    this.desiredQuantity = desiredQuantity
  }
}
