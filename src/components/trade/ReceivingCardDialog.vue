<script setup>
import CardLookupDialog from '../cards/CardLookupDialog.vue'
import ReceivingCardForm from './ReceivingCardForm.vue'

defineProps({
  errorMessage: { type: String, default: '' },
})

const open = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['submit', 'clear-error'])
</script>

<template>
  <CardLookupDialog v-model="open" details-title="Receiving details" @back="emit('clear-error')">
    <template #details="{ card, back }">
      <ReceivingCardForm
        :key="card.scryfallId"
        :card="card"
        :error-message="errorMessage"
        @back="back"
        @submit="emit('submit', { card, details: $event })"
      />
    </template>
  </CardLookupDialog>
</template>
