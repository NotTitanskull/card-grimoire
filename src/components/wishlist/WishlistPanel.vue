<script setup>
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import CardLookupDialog from '../cards/CardLookupDialog.vue'
import InventoryForm from '../cards/InventoryForm.vue'
import DialogFrame from '../layout/DialogFrame.vue'
import WishlistQuantityForm from './WishlistQuantityForm.vue'
import {
  addWishlistEntry,
  buyWishlistEntry,
  getWishlistEntries,
  removeWishlistEntry,
  updateWishlistEntry,
  WishlistEntryExistsError,
  WishlistPurchaseConflictError,
} from '../../services/wishlist.js'

/** @typedef {import('../../services/wishlist.js').WishlistRecord} WishlistRecord */
/** @typedef {import('../../models/WishlistEntry.js').WishlistEntry} WishlistEntry */

const props = defineProps({ userId: { type: String, required: true } })
const emit = defineEmits(['purchased'])
const addOpen = defineModel('addOpen', { type: Boolean, required: true })
/** @type {import('vue').ShallowRef<WishlistRecord[]>} */
const records = shallowRef([])
const loading = ref(true)
const loadError = ref('')
const notice = ref('')
const saving = ref(false)
const saveError = ref('')
const editOpen = ref(false)
const purchaseOpen = ref(false)
const removeOpen = ref(false)
const selected = shallowRef(/** @type {WishlistRecord | null} */ (null))
let purchaseId = ''
let active = true

async function loadWishlist() {
  loading.value = true
  loadError.value = ''

  try {
    records.value = await getWishlistEntries(props.userId)
  } catch {
    loadError.value = 'Unable to load your wishlist. Please try again.'
  } finally {
    loading.value = false
  }
}

/** @param {WishlistRecord} record Saved printing to edit. */
function openEdit(record) {
  selected.value = record
  saveError.value = ''
  editOpen.value = true
}

/** @param {WishlistRecord} record Saved printing to buy. */
function openPurchase(record) {
  selected.value = record
  saveError.value = ''
  purchaseId = crypto.randomUUID()
  purchaseOpen.value = true
}

/** @param {WishlistRecord} record Saved printing to remove. */
function openRemoval(record) {
  selected.value = record
  saveError.value = ''
  removeOpen.value = true
}

/** @param {WishlistEntry} entry Desired printing and validated quantity. */
async function saveEntry(entry) {
  if (saving.value) return

  const editing = editOpen.value
  saveError.value = ''
  notice.value = ''
  saving.value = true

  try {
    if (editing) await updateWishlistEntry(props.userId, entry)
    else await addWishlistEntry(props.userId, entry)
    if (!active) return

    if (editing) editOpen.value = false
    else addOpen.value = false
    notice.value = editing
      ? 'Wanted quantity updated.'
      : `${entry.card.name} added to your wishlist.`
    await loadWishlist()
  } catch (error) {
    saveError.value =
      error instanceof WishlistEntryExistsError
        ? 'This printing is already on your wishlist. Edit its wanted quantity from the list.'
        : 'Unable to save this wishlist entry. Please try again.'
  } finally {
    saving.value = false
  }
}

/** @param {import('../../models/Inventory.js').Inventory} entry Bought copies and their details. */
async function confirmPurchase(entry) {
  if (saving.value) return

  saveError.value = ''
  notice.value = ''
  saving.value = true

  try {
    await buyWishlistEntry(props.userId, purchaseId, entry)
    if (!active) return

    purchaseOpen.value = false
    notice.value = `${entry.card.name} added to your collection.`
    emit('purchased')
    await loadWishlist()
  } catch (error) {
    if (error instanceof WishlistPurchaseConflictError) {
      saveError.value = error.message
      await loadWishlist()
    } else {
      saveError.value = 'Unable to save your purchase. Please try again.'
    }
  } finally {
    saving.value = false
  }
}

/** Removes the selected printing after the user confirms. */
async function confirmRemoval() {
  const record = selected.value
  if (!record || saving.value) return

  saveError.value = ''
  notice.value = ''
  saving.value = true

  try {
    await removeWishlistEntry(props.userId, record.id)
    if (!active) return
    notice.value = `${record.entry.card.name} removed from your wishlist.`
    removeOpen.value = false
    await loadWishlist()
  } catch {
    saveError.value = 'Unable to remove this wishlist entry. Please try again.'
  } finally {
    saving.value = false
  }
}

onMounted(loadWishlist)
onBeforeUnmount(() => {
  active = false
})
</script>

<template>
  <section :aria-busy="loading">
    <q-banner v-if="notice" class="bg-green-1 text-positive rounded-borders q-mb-md" role="status">
      {{ notice }}
    </q-banner>

    <div v-if="loading" class="collection-list" role="status" aria-label="Loading wishlist">
      <div
        v-for="row in 3"
        :key="row"
        class="collection-list-row items-center q-gutter-x-sm q-pa-sm"
        aria-hidden="true"
      >
        <q-skeleton type="rect" class="collection-card-thumbnail" />
        <div class="col">
          <q-skeleton type="text" width="45%" />
          <q-skeleton type="text" width="30%" />
        </div>
      </div>
    </div>

    <q-banner v-else-if="loadError" class="collection-error bg-red-1 text-negative" role="alert">
      {{ loadError }}
      <template #action>
        <q-btn flat no-caps label="Retry" @click="loadWishlist" />
      </template>
    </q-banner>

    <ul v-else-if="records.length" class="collection-list" aria-label="Wanted printings">
      <li v-for="record in records" :key="record.id" class="collection-list-row">
        <button
          type="button"
          class="collection-card-row"
          :aria-label="`Edit wishlist entry for ${record.entry.card.name}, ${record.entry.card.setName}, number ${record.entry.card.collectorNumber}`"
          aria-haspopup="dialog"
          :disabled="saving"
          @click="openEdit(record)"
        >
          <img
            v-if="record.entry.card.imageUrl"
            :src="record.entry.card.imageUrl"
            class="collection-card-thumbnail"
            width="48"
            height="67"
            loading="lazy"
            alt=""
          />
          <span v-else class="collection-card-thumbnail collection-thumbnail-fallback">
            <q-icon name="style" size="1.5rem" aria-hidden="true" />
          </span>
          <span class="collection-card-summary">
            <span class="collection-card-title">{{ record.entry.card.name }}</span>
            <span class="collection-printing">
              <span>{{ record.entry.card.setName }}</span>
              <span>#{{ record.entry.card.collectorNumber }}</span>
            </span>
          </span>
        </button>

        <div class="collection-row-actions">
          <span class="collection-quantity">{{ record.entry.desiredQuantity }} wanted</span>
          <q-btn
            class="collection-row-menu"
            flat
            round
            dense
            icon="more_vert"
            :aria-label="`Wishlist actions for ${record.entry.card.name}`"
            :disable="saving"
          >
            <q-menu class="grimoire-options" anchor="bottom end" self="top end">
              <q-list>
                <q-item v-close-popup clickable @click="openPurchase(record)">
                  <q-item-section>Mark as bought</q-item-section>
                </q-item>
                <q-item v-close-popup clickable @click="openEdit(record)">
                  <q-item-section>Edit quantity</q-item-section>
                </q-item>
                <q-item v-close-popup clickable class="text-negative" @click="openRemoval(record)">
                  <q-item-section>Remove</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </div>
      </li>
    </ul>

    <div v-else class="collection-empty" role="status">
      <q-icon name="bookmark_border" aria-hidden="true" />
      <p>Your wishlist is empty. Add a printing to get started.</p>
    </div>

    <CardLookupDialog
      v-model="addOpen"
      details-title="Wishlist details"
      :saving="saving"
      @back="saveError = ''"
    >
      <template #details="{ card, back }">
        <WishlistQuantityForm
          :key="card.scryfallId"
          :card="card"
          :saving="saving"
          :save-error="saveError"
          submit-label="Save to wishlist"
          back-label="Back to printings"
          @back="back"
          @submit="saveEntry"
        />
      </template>
    </CardLookupDialog>

    <DialogFrame
      v-model="purchaseOpen"
      title="Mark as bought"
      icon="shopping_cart"
      :persistent="saving"
    >
      <InventoryForm
        v-if="selected && purchaseOpen"
        :card="selected.entry.card"
        :initial-quantity="selected.entry.desiredQuantity"
        :max-quantity="selected.entry.desiredQuantity"
        :saving="saving"
        :save-error="saveError"
        cancel-label="Cancel"
        @cancel="purchaseOpen = false"
        @submit="confirmPurchase"
      />
    </DialogFrame>

    <DialogFrame v-model="editOpen" title="Edit wanted quantity" icon="edit" :persistent="saving">
      <WishlistQuantityForm
        v-if="selected && editOpen"
        :card="selected.entry.card"
        :initial-quantity="selected.entry.desiredQuantity"
        :saving="saving"
        :save-error="saveError"
        submit-label="Save changes"
        back-label="Cancel"
        @back="editOpen = false"
        @submit="saveEntry"
      />
    </DialogFrame>

    <DialogFrame
      v-model="removeOpen"
      title="Remove from wishlist?"
      icon="bookmark_remove"
      width="28rem"
      :persistent="saving"
      danger
    >
      <p v-if="selected" class="q-ma-none">
        Remove <strong>{{ selected.entry.card.name }}</strong> ({{ selected.entry.card.setName }} ·
        #{{ selected.entry.card.collectorNumber }}) from your wishlist?
      </p>
      <q-banner v-if="saveError" class="bg-red-1 text-negative q-mt-md" role="alert">
        {{ saveError }}
      </q-banner>
      <template #actions>
        <q-btn flat no-caps label="Cancel" :disable="saving" @click="removeOpen = false" />
        <q-btn
          unelevated
          no-caps
          color="negative"
          label="Remove"
          :loading="saving"
          :disable="saving"
          @click="confirmRemoval"
        />
      </template>
    </DialogFrame>
  </section>
</template>
