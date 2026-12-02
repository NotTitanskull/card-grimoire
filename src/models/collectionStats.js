const rarityLabels = new Map([
  ['common', 'Common'],
  ['uncommon', 'Uncommon'],
  ['rare', 'Rare'],
  ['mythic', 'Mythic'],
  ['special', 'Special'],
  ['bonus', 'Bonus'],
  ['other', 'Other'],
])

/** @typedef {{ label: string, copies: number }} RarityCount */

/**
 * Summarizes the full collection after its variants have been grouped by printing.
 * Each group's copy count already includes copies assigned to binders.
 * @param {Iterable<{ card: Pick<import('./Card.js').Card, 'rarity'>, copies: number }>} printings
 * @returns {{ printings: number, copies: number, rarityCounts: RarityCount[] }}
 */
export function summarizeCollection(printings) {
  const counts = new Map()
  let printingCount = 0
  let totalCopies = 0

  for (const { card, copies } of printings) {
    const rarity = card.rarity.trim().toLowerCase()
    const bucket = rarityLabels.has(rarity) ? rarity : 'other'
    counts.set(bucket, (counts.get(bucket) ?? 0) + copies)
    printingCount += 1
    totalCopies += copies
  }

  const rarityCounts = Array.from(rarityLabels, ([rarity, label]) => ({
    label,
    copies: counts.get(rarity) ?? 0,
  })).filter(({ copies }) => copies > 0)

  return { printings: printingCount, copies: totalCopies, rarityCounts }
}
