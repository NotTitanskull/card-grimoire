<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { loginUser, registerUser, requestPasswordReset } from '../services/auth'

const router = useRouter()

const mode = ref('login')
const email = ref('')
const password = ref('')
const submitting = ref(false)
const errorMessage = ref('')
const resetRequested = ref(false)

const submitLabels = {
  login: 'Sign in',
  register: 'Create account',
  reset: 'Send reset link',
}

const emailRules = [(value) => Boolean(value.trim()) || 'Enter your email address.']

const passwordRules = [(value) => Boolean(value) || 'Enter your password.']

/**
 * Submits credentials or requests a password reset through the authentication service.
 * @returns {Promise<void>}
 */
async function submit() {
  if (submitting.value || resetRequested.value) return

  submitting.value = true
  errorMessage.value = ''

  try {
    if (mode.value === 'reset') {
      await requestPasswordReset(email.value)
      resetRequested.value = true
      return
    }

    if (mode.value === 'register') {
      await registerUser(email.value, password.value)
    } else {
      await loginUser(email.value, password.value)
    }

    password.value = ''
    await router.push({ name: 'collection' })
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error('Authentication error code:', error.code)
    }
    const messages = {
      'auth/invalid-email': 'Enter a valid email address.',
      'auth/invalid-credential': 'Unable to sign in. Check your email and password.',
      'auth/weak-password': 'Choose a stronger password that meets the account requirements.',
      'auth/password-does-not-meet-requirements':
        'Choose a password that meets the account requirements.',
      'auth/email-already-in-use': 'Unable to create this account. Try signing in instead.',
      'auth/too-many-requests': 'Too many attempts. Please try again later.',
      'auth/network-request-failed': 'Unable to connect. Check your connection and try again.',
    }

    const fallback =
      mode.value === 'reset'
        ? 'Unable to send a reset link. Please try again.'
        : 'Authentication failed. Please try again.'
    errorMessage.value = messages[error.code] ?? fallback
  } finally {
    submitting.value = false
  }
}

/**
 * Clears sensitive input and feedback when switching form modes.
 * @param {'login' | 'register' | 'reset'} nextMode Target form.
 * @returns {void}
 */
function changeMode(nextMode) {
  mode.value = nextMode
  password.value = ''
  errorMessage.value = ''
  resetRequested.value = false
}
</script>

<template>
  <section class="auth-page">
    <h1 class="text-h4 text-weight-bold q-mt-none q-mb-sm">
      {{ mode === 'reset' ? 'Reset your password' : 'Your Card Grimoire' }}
    </h1>
    <p v-if="mode === 'reset' && !resetRequested">Enter the email address you use to sign in.</p>
    <p v-else-if="mode !== 'reset'">Sign in or create an account to manage your collection.</p>

    <q-card flat bordered>
      <q-tabs
        v-if="mode !== 'reset'"
        :model-value="mode"
        active-color="primary"
        indicator-color="primary"
        no-caps
        @update:model-value="changeMode"
      >
        <q-tab name="login" label="Sign in" :disable="submitting" />
        <q-tab name="register" label="Create account" :disable="submitting" />
      </q-tabs>

      <q-separator v-if="mode !== 'reset'" />

      <q-card-section>
        <q-form :key="mode" class="q-gutter-y-md" @submit="submit">
          <q-input
            v-if="!resetRequested"
            v-model="email"
            label="Email address"
            type="email"
            autocomplete="email"
            outlined
            hide-bottom-space
            :rules="emailRules"
            :disable="submitting"
            :autofocus="mode === 'reset'"
          />

          <q-input
            v-if="mode !== 'reset'"
            v-model="password"
            label="Password"
            type="password"
            :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
            outlined
            hide-bottom-space
            :rules="passwordRules"
            :disable="submitting"
          />

          <div v-if="mode === 'login'" class="row justify-end">
            <q-btn
              flat
              no-caps
              color="primary"
              label="Forgot password?"
              :disable="submitting"
              @click="changeMode('reset')"
            />
          </div>

          <q-banner v-if="errorMessage" class="bg-red-1 text-negative rounded-borders" role="alert">
            {{ errorMessage }}
          </q-banner>

          <q-btn
            v-if="!resetRequested"
            type="submit"
            color="primary"
            class="full-width"
            :label="submitLabels[mode]"
            :loading="submitting"
            :disable="submitting"
            no-caps
          />

          <q-banner
            v-if="resetRequested"
            class="bg-green-1 text-positive rounded-borders"
            role="status"
          >
            If an account exists for that email, you’ll receive a link to reset your password.
          </q-banner>

          <q-btn
            v-if="mode === 'reset'"
            flat
            no-caps
            color="primary"
            class="full-width"
            label="Back to sign in"
            :disable="submitting"
            @click="changeMode('login')"
          />
        </q-form>
      </q-card-section>
    </q-card>
  </section>
</template>

<style scoped lang="scss">
.auth-page {
  width: 100%;
  max-width: 28rem;
  margin-inline: auto;
}
</style>
