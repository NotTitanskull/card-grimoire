<script setup>
import { ref } from 'vue'
import { Card } from '../../models/Card.js'
import { WishlistEntry } from '../../models/WishlistEntry.js'

const props = defineProps({
  card: { type: Card, required: true },
  initialQuantity: { type: Number, default: 1 },
  saving: { type: Boolean, default: false },
  saveError: { type: String, default: '' },
  submitLabel: { type: String, required: true },
  backLabel: { type: String, required: true },
})

const emit = defineEmits(['submit', 'back'])
const quantity = ref(props.initialQuantity)

function validateQuantity(value) {
  const count = Number(value)
  return (Number.isSafeInteger(count) && count > 0) || 'Enter a whole number of copies, at least 1.'
}

/** Emits a validated wishlist entry after the quantity field passes validation. */
function submit() {
  if (props.saving || validateQuantity(quantity.value) !== true) return
  emit('submit', new WishlistEntry(props.card, Number(quantity.value)))
}
</script>

<template>
  <q-form class="card-form" @submit="submit">
    <div class="card-form-summary">
      <h3>{{ card.name }}</h3>
      <p>{{ card.setName }} · #{{ card.collectorNumber }}</p>
    </div>

    <q-input
      v-model="quantity"
      label="Wanted quantity"
      type="number"
      inputmode="numeric"
      min="1"
      step="1"
      outlined
      :rules="[validateQuantity]"
      :disable="saving"
    />

    <q-banner v-if="saveError" class="bg-red-1 text-negative" role="alert">
      {{ saveError }}
    </q-banner>

    <div class="card-form-actions">
      <q-btn flat no-caps :label="backLabel" :disable="saving" @click="emit('back')" />
      <q-btn
        unelevated
        no-caps
        type="submit"
        color="primary"
        :label="submitLabel"
        :loading="saving"
        :disable="saving"
      />
    </div>
  </q-form>
</template>
