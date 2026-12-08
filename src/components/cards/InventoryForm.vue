<script setup>
import { ref } from 'vue'
import { Card } from '@/models/Card.js'
import { CARD_CONDITIONS } from '@/models/cardConditions.js'
import { Inventory } from '@/models/Inventory.js'
import { InventoryFactory } from '@/factories/InventoryFactory.js'

const props = defineProps({
  saving: {
    type: Boolean,
    default: false,
  },
  saveError: {
    type: String,
    default: '',
  },
  card: {
    type: Card,
    required: true,
  },
  initialEntry: {
    type: Inventory,
    default: null,
  },
  initialQuantity: { type: Number, default: 1 },
  maxQuantity: { type: Number, default: undefined },
  cancelLabel: { type: String, default: '' },
})

const emit = defineEmits(['submit', 'cancel'])

const finishLabels = { nonfoil: 'Nonfoil', foil: 'Foil', etched: 'Etched' }

const quantity = ref(props.initialEntry?.quantity ?? props.initialQuantity)
const condition = ref(props.initialEntry?.condition ?? 'Near Mint')
const finish = ref(props.initialEntry?.finish ?? props.card.finishes[0])

const initialPrice = props.initialEntry?.purchasePriceMinor

const purchasePrice = ref(initialPrice == null ? '' : (initialPrice / 100).toFixed(2))

const favorite = ref(props.initialEntry?.favorite ?? false)
const availableForTrade = ref(props.initialEntry?.availableForTrade ?? false)
const errorMessage = ref('')

/**
 * Converts a USD amount into integer cents.
 * @param {string} value Dollar amount entered in the form.
 * @returns {number|null} Per-copy cost in cents, or null when blank.
 * @throws {TypeError} If the amount is invalid or too large.
 */
function parsePurchasePrice(value) {
  const trimmed = value.trim()

  if (trimmed === '') return null

  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    throw new TypeError('Enter a price such as 4, 4.50, or leave it blank.')
  }

  const [dollars, cents = ''] = trimmed.split('.')
  const amount = Number(dollars) * 100 + Number(cents.padEnd(2, '0'))

  if (!Number.isSafeInteger(amount)) {
    throw new TypeError('Purchase price is too large.')
  }

  return amount
}

/**
 * Validates ownership details and emits the completed entry.
 * @returns {void}
 */
function submitEntry() {
  if (props.saving) return

  errorMessage.value = ''

  let entry

  try {
    const changes = {
      quantity: Number(quantity.value),
      condition: condition.value,
      finish: finish.value,
      purchasePriceMinor: parsePurchasePrice(purchasePrice.value),
      favorite: favorite.value,
      availableForTrade: availableForTrade.value,
    }

    if (props.maxQuantity != null && changes.quantity > props.maxQuantity) {
      throw new TypeError(`Enter at most ${props.maxQuantity} wanted copies.`)
    }

    if (props.initialEntry) {
      entry = InventoryFactory.copy(props.initialEntry)
      entry.updateDetails(changes)
    } else {
      entry = InventoryFactory.create(props.card, changes)
    }
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : 'Please check your ownership details.'
    return
  }

  emit('submit', entry)
}
</script>

<template>
  <q-form class="card-form" @submit="submitEntry">
    <div class="card-form-summary">
      <h3>{{ card.name }}</h3>
      <p>{{ card.setName }} · #{{ card.collectorNumber }}</p>
    </div>

    <q-banner
      v-if="errorMessage || saveError"
      class="bg-red-1 text-negative rounded-borders"
      role="alert"
    >
      {{ errorMessage || saveError }}
    </q-banner>

    <div class="card-form-section">
      <div class="card-form-copy-details">
        <q-select
          v-model="condition"
          :disable="saving"
          outlined
          hide-bottom-space
          label="Condition"
          popup-content-class="grimoire-options"
          :options="CARD_CONDITIONS"
        />

        <q-input
          v-model.number="quantity"
          :disable="saving"
          outlined
          hide-bottom-space
          type="number"
          label="Quantity"
          min="1"
          :max="maxQuantity"
          step="1"
          required
        />
      </div>

      <q-field
        v-if="card.finishes.length > 1"
        tag="div"
        label="Finish"
        outlined
        stack-label
        hide-bottom-space
        :disable="saving"
      >
        <template #control>
          <div class="finish-options" role="radiogroup" aria-label="Finish">
            <q-radio
              v-for="option in card.finishes"
              :key="option"
              v-model="finish"
              :val="option"
              :label="finishLabels[option] ?? option"
              :disable="saving"
              dense
            />
          </div>
        </template>
      </q-field>
      <p v-else class="q-mb-none">Finish: {{ finishLabels[finish] ?? finish }}</p>
    </div>

    <q-input
      v-model="purchasePrice"
      :disable="saving"
      outlined
      type="text"
      inputmode="decimal"
      label="Purchase price per copy (optional)"
      prefix="$"
      hint="USD — leave blank if unknown."
    />

    <div class="column">
      <q-checkbox :disable="saving" v-model="favorite" label="Favorite" />
      <q-checkbox :disable="saving" v-model="availableForTrade" label="Available for trade" />
    </div>

    <div class="card-form-actions">
      <q-btn
        :disable="saving"
        flat
        no-caps
        :label="cancelLabel || (initialEntry ? 'Cancel' : 'Back to printings')"
        @click="emit('cancel')"
      />

      <q-btn
        type="submit"
        unelevated
        color="primary"
        no-caps
        :label="initialEntry ? 'Save changes' : 'Save to collection'"
        :loading="saving"
        :disable="saving"
      />
    </div>
  </q-form>
</template>

<style scoped>
.finish-options {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1rem;
}

.finish-options .q-radio {
  min-height: 1.5rem;
}
</style>
