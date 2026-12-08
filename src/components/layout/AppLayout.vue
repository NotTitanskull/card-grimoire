<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.js'
import { logoutUser } from '@/services/auth.js'
import AppNavigation from './AppNavigation.vue'

const router = useRouter()
const authStore = useAuthStore()

const signingOut = ref(false)
const logoutError = ref('')

/**
 * Signs out through Firebase and returns to the authentication screen.
 * @returns {Promise<void>}
 */
async function handleLogout() {
  if (signingOut.value) return

  signingOut.value = true
  logoutError.value = ''

  try {
    await logoutUser()
    await router.replace({ name: 'auth' })
  } catch {
    logoutError.value = 'Unable to complete sign-out. Please try again.'
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <div class="app-layout">
    <header class="app-header">
      <div class="page-container app-header-content">
        <RouterLink
          class="app-brand"
          :to="{ name: authStore.isAuthenticated ? 'collection' : 'auth' }"
        >
          <span class="app-brand-content">
            <img src="/card-grimoire.png" width="36" height="36" alt="" />
            <span>Card Grimoire</span>
          </span>
        </RouterLink>

        <AppNavigation v-if="authStore.isAuthenticated" class="desktop-navigation" />

        <q-btn
          v-if="authStore.isAuthenticated"
          class="sign-out-button"
          outline
          no-caps
          color="primary"
          icon="logout"
          label="Sign out"
          :loading="signingOut"
          :disable="signingOut"
          @click="handleLogout"
        />
      </div>
    </header>

    <main class="page-container app-main">
      <q-banner
        v-if="logoutError"
        class="bg-red-1 text-negative q-mb-md rounded-borders"
        role="alert"
      >
        {{ logoutError }}
      </q-banner>
      <slot />
    </main>

    <footer class="page-container app-footer">
      <small>Card Grimoire</small>
      <AppNavigation v-if="authStore.isAuthenticated" class="mobile-navigation" />
    </footer>
  </div>
</template>

<style scoped lang="scss">
.app-layout {
  --navigation-tab-height: 4.5rem;
  --mobile-nav-clearance: calc(
    var(--navigation-tab-height) + 1px + env(safe-area-inset-bottom, 0px)
  );

  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  color: #212529;
  background-color: #f5f7fb;
  padding-bottom: var(--mobile-nav-clearance);

  @media (min-width: 768px) {
    padding-bottom: 0;
  }
}

.page-container {
  width: 100%;
  max-width: 1140px;
  margin-inline: auto;
  padding-inline: 1rem;
}

.app-header {
  background-color: #fff;
  border-bottom: 1px solid var(--surface-border);

  &-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 4.5rem;
    gap: clamp(0.5rem, 2.5vw, 1rem);
    flex-wrap: wrap;
    padding-block: 0.5rem;
  }
}

.app-brand {
  font-size: clamp(1.0625rem, 4.75vw, 1.375rem);
  font-weight: 700;
  line-height: 1.2;
  color: inherit;
  text-decoration: none;

  &:hover {
    color: $primary;
  }

  &:focus-visible {
    outline: 3px solid $primary;
    outline-offset: 4px;
  }
}

.app-brand-content {
  // An inline flex box keeps the wordmark separate from the link's text decoration.
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
  vertical-align: middle;

  img {
    display: block;
    flex-shrink: 0;
    width: clamp(2rem, 9vw, 2.25rem);
    height: auto;
  }
}

.sign-out-button {
  flex-shrink: 0;
  border-radius: 0.75rem;
  padding-inline: clamp(0.5rem, 2vw, 0.75rem);
}

.app-main {
  flex: 1;
  padding-block: 1.5rem;
}

.app-footer {
  padding-block: 1rem;
  border-top: 1px solid var(--surface-border);
}

.desktop-navigation {
  display: none;
}

.mobile-navigation {
  position: fixed;
  inset: auto 0 0;
  z-index: 100;
  padding-bottom: env(safe-area-inset-bottom);
  background-color: #fff;
  border-top: 1px solid var(--surface-border);
}

@media (min-width: 768px) {
  .desktop-navigation {
    display: block;
    margin-left: auto;
  }
  .mobile-navigation {
    display: none;
  }
}
</style>
