<script setup lang="ts">
import { onMounted } from 'vue'
import AppHeader from '@/components/AppHeader.vue'
import { useAuthStore } from '@/stores/auth'
import { usePlacesStore } from '@/stores/places'
import { useSettingsStore } from '@/stores/settings'

const auth = useAuthStore()
const places = usePlacesStore()
useSettingsStore() // підхоплює одиниці з профілю після входу

onMounted(async () => {
  await auth.init()
  await places.load().catch(() => {})
})
</script>

<template>
  <AppHeader />
  <main>
    <RouterView />
  </main>
  <footer class="container footer">
    Weather data by
    <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (<a
      href="https://creativecommons.org/licenses/by/4.0/"
      target="_blank"
      rel="noopener"
      >CC BY 4.0</a
    >)
  </footer>
</template>

<style scoped>
main {
  min-height: calc(100vh - 64px - 60px);
}
.footer {
  padding-top: 20px;
  padding-bottom: 24px;
  font-size: 13px;
  color: var(--text-muted);
  text-align: center;
}
</style>
