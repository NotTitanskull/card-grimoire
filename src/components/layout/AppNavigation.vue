<script setup>
const links = [
  { name: 'collection', label: 'Collection', icon: 'collections_bookmark' },
  { name: 'trade', label: 'Trade', icon: 'swap_horiz' },
  { name: 'binders', label: 'Binders', icon: 'menu_book' },
]
</script>

<template>
  <nav aria-label="Main navigation">
    <q-tabs
      class="navigation-tabs"
      active-color="primary"
      indicator-color="transparent"
      align="justify"
      no-caps
    >
      <q-route-tab
        v-for="link in links"
        :key="link.name"
        :to="{ name: link.name }"
        :ripple="false"
        class="navigation-tab"
        exact
      >
        <div>
          <span class="navigation-tab-content">
            <q-icon :name="link.icon" class="q-tab__icon" aria-hidden="true" />
            <span class="q-tab__label">{{ link.label }}</span>
          </span>
        </div>
      </q-route-tab>
    </q-tabs>
  </nav>
</template>

<style scoped lang="scss">
.navigation-tabs {
  padding: 0.25rem;

  :deep(.q-tabs__content) {
    gap: 0.25rem;
  }
}

.navigation-tab {
  min-height: 4.5rem;
  border-radius: 0.75rem;
  text-decoration: none;

  &.q-tab--active {
    background-color: var(--surface-muted);
  }

  &:focus-visible {
    outline: 2px solid $primary;
    outline-offset: -2px;
  }
}

.navigation-tab-content {
  // Keep the icon and label together without propagating the link's text decoration.
  display: inline-grid;
  justify-items: center;
  vertical-align: middle;
}
</style>
