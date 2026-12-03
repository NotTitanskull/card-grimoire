<script setup>
/** @typedef {{ name: string, label: string, icon: string, panelId?: string }} Segment */

const active = defineModel({ type: String, required: true })
defineProps({
  segments: {
    type: /** @type {import('vue').PropType<[Segment, Segment]>} */ (Array),
    required: true,
  },
})
</script>

<template>
  <q-tabs
    v-model="active"
    inline-label
    active-color="primary"
    no-caps
    class="segmented-tabs"
    :class="{ 'segmented-tabs-second': active === segments[1].name }"
  >
    <q-tab
      v-for="segment in segments"
      :key="segment.name"
      :id="segment.panelId ? `${segment.panelId}-tab` : undefined"
      :aria-controls="segment.panelId"
      :name="segment.name"
      :label="segment.label"
      :icon="segment.icon"
      :ripple="false"
    />
  </q-tabs>
</template>

<style scoped>
.segmented-tabs {
  --switch-inset: 0.25rem;
  --switch-outer-radius: 0.625rem;

  isolation: isolate;
  width: 16rem;
  max-width: 100%;
  padding: var(--switch-inset);
  border: 1px solid var(--surface-border);
  border-radius: 0.875rem;
  background: var(--surface-muted);
}

.segmented-tabs::before {
  --thumb-start-radius: var(--switch-outer-radius);
  --thumb-end-radius: 0;

  content: '';
  position: absolute;
  z-index: -1;
  inset-block: var(--switch-inset);
  inset-inline-start: var(--switch-inset);
  inline-size: calc(50% - var(--switch-inset));
  border-start-start-radius: var(--thumb-start-radius);
  border-end-start-radius: var(--thumb-start-radius);
  border-start-end-radius: var(--thumb-end-radius);
  border-end-end-radius: var(--thumb-end-radius);
  background: #fff;
  box-shadow: 0 1px 2px #19263b14;
  pointer-events: none;
  transition: inset-inline-start 180ms ease;
}

.segmented-tabs-second::before {
  --thumb-start-radius: 0;
  --thumb-end-radius: var(--switch-outer-radius);

  inset-inline-start: 50%;
}

.segmented-tabs :deep(.q-tab) {
  flex: 1 1 0;
  min-height: 2.75rem;
}

.segmented-tabs :deep(.q-tab:first-child) {
  border-start-start-radius: var(--switch-outer-radius);
  border-end-start-radius: var(--switch-outer-radius);
}

.segmented-tabs :deep(.q-tab:last-child) {
  border-start-end-radius: var(--switch-outer-radius);
  border-end-end-radius: var(--switch-outer-radius);
}

.segmented-tabs :deep(.q-tab > .q-focus-helper) {
  opacity: 0;
}

.segmented-tabs :deep(.q-tab:focus-visible) {
  outline: 2px solid var(--q-primary);
  outline-offset: -2px;
}

.segmented-tabs :deep(.q-tab__indicator) {
  display: none;
}

@media (any-hover: hover) {
  .segmented-tabs :deep(.q-tab--inactive:hover) {
    background: color-mix(in srgb, var(--q-primary) 5%, transparent);
    opacity: 1;
  }
}

@media (max-width: 640px) {
  .segmented-tabs {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .segmented-tabs::before,
  .segmented-tabs :deep(.q-tab) {
    transition: none;
  }
}
</style>
