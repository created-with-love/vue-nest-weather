<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const { mode } = defineProps<{ mode: 'login' | 'register' }>()
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const email = ref('')
const password = ref('')
const error = ref<string | null>(null)
const submitting = ref(false)

const isLogin = computed(() => mode === 'login')

/** Повертаємо лише на внутрішні шляхи — захист від open redirect. */
const redirectTo = computed(() => {
  const r = route.query.redirect
  return typeof r === 'string' && r.startsWith('/') && !r.startsWith('//') ? r : '/'
})

async function submit() {
  error.value = null
  submitting.value = true
  try {
    if (isLogin.value) await auth.login(email.value, password.value)
    else await auth.register(email.value, password.value)
    await router.replace(redirectTo.value)
  } catch (err) {
    error.value = (err as Error).message
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="container page">
    <form class="card form" novalidate @submit.prevent="submit">
      <h1>{{ isLogin ? 'Welcome back' : 'Create an account' }}</h1>
      <p class="muted">
        {{
          isLogin
            ? 'Sign in to see your favorite cities.'
            : 'Save favorite cities and your preferred units.'
        }}
      </p>

      <label>
        <span>Email</span>
        <input v-model.trim="email" type="email" autocomplete="email" required />
      </label>
      <label>
        <span>Password</span>
        <input
          v-model="password"
          type="password"
          :autocomplete="isLogin ? 'current-password' : 'new-password'"
          minlength="8"
          required
        />
        <small v-if="!isLogin" class="muted">At least 8 characters</small>
      </label>

      <p v-if="error" class="error-box" role="alert">{{ error }}</p>

      <button type="submit" class="btn btn-primary" :disabled="submitting">
        {{ submitting ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account' }}
      </button>

      <p class="switch muted">
        <template v-if="isLogin">
          New here?
          <RouterLink :to="{ name: 'register', query: route.query }">Create an account</RouterLink>
        </template>
        <template v-else>
          Already have an account?
          <RouterLink :to="{ name: 'login', query: route.query }">Sign in</RouterLink>
        </template>
      </p>
    </form>
  </div>
</template>

<style scoped>
.page {
  padding-top: 48px;
  padding-bottom: 48px;
}
.form {
  max-width: 400px;
  margin: 0 auto;
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
h1 {
  font-size: 26px;
}
.form > p.muted {
  margin: -8px 0 4px;
}
label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-weight: 500;
  font-size: 14px;
}
input {
  height: 44px;
  padding: 0 14px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface-solid);
  outline: none;
  font-size: 16px;
}
input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 4px var(--primary-soft);
}
.error-box {
  margin: 0;
}
.btn-primary {
  height: 44px;
}
.switch {
  margin: 0;
  text-align: center;
  font-size: 14px;
}
</style>
