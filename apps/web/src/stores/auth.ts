import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authApi } from '@/api/endpoints'
import type { Units, User } from '@/api/types'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  /** true після першої перевірки сесії — до цього не знаємо, гість це чи ні. */
  const ready = ref(false)
  const isLoggedIn = computed(() => user.value !== null)

  let initPromise: Promise<void> | null = null
  /** Ідемпотентно: роутер-гард і App можуть викликати одночасно. */
  function init() {
    initPromise ??= authApi
      .me()
      .then((r) => {
        user.value = r.user
      })
      .catch(() => {
        user.value = null
      })
      .finally(() => {
        ready.value = true
      })
    return initPromise
  }

  async function login(email: string, password: string) {
    user.value = (await authApi.login(email, password)).user
  }

  async function register(email: string, password: string) {
    user.value = (await authApi.register(email, password)).user
  }

  async function logout() {
    await authApi.logout()
    user.value = null
  }

  async function saveUnits(units: Units) {
    if (!user.value) return
    user.value = (await authApi.settings(units)).user
  }

  return { user, ready, isLoggedIn, init, login, register, logout, saveUnits }
})
