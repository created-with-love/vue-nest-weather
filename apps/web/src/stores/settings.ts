import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { Units } from '@/api/types'
import { readJson, writeJson } from '@/lib/storage'
import { useAuthStore } from './auth'

const KEY = 'weather.units'

/** Одиниці виміру: у гостя — localStorage, у користувача — ще й профіль на бекенді. */
export const useSettingsStore = defineStore('settings', () => {
  const auth = useAuthStore()
  const units = ref<Units>(readJson<Units>(KEY, defaultUnits()))

  // Після входу підтягуємо збережене в профілі значення.
  watch(
    () => auth.user?.units,
    (fromProfile) => {
      if (fromProfile) units.value = fromProfile
    },
    { immediate: true },
  )

  function setUnits(next: Units) {
    units.value = next
    writeJson(KEY, next)
    if (auth.user && auth.user.units !== next) void auth.saveUnits(next).catch(() => {})
  }

  const toggleUnits = () => setUnits(units.value === 'metric' ? 'imperial' : 'metric')

  return { units, setUnits, toggleUnits }
})

/** США, Ліберія, М'янма користуються °F. */
function defaultUnits(): Units {
  const lang = typeof navigator === 'undefined' ? '' : navigator.language
  return /^en-(US|LR)|^my/.test(lang) ? 'imperial' : 'metric'
}
