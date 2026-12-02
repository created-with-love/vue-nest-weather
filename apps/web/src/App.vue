<script setup lang="ts">
import { onMounted } from 'vue'
import { slowRequests } from '@/api/client'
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
  <Transition name="toast">
    <div v-if="slowRequests > 0" class="toast" role="status">
      <span class="dot" aria-hidden="true" />
      Waking up the server — the free hosting sleeps when idle, this can take up to a minute…
    </div>
  </Transition>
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
.toast {
  position: fixed;
  left: 50%;
  bottom: 20px;
  z-index: 50;
  display: flex;
  align-items: center;
  gap: 10px;
  width: max-content;
  max-width: calc(100vw - 32px);
  padding: 12px 18px;
  transform: translateX(-50%);
  border-radius: var(--radius-sm);
  background: var(--surface-solid);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
  font-size: 14px;
}
.dot {
  flex: none;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--warm);
  animation: pulse 1.2s ease-in-out infinite;
}
@keyframes pulse {
  50% {
    opacity: 0.3;
  }
}
.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.2s,
    transform 0.2s;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, 8px);
}
</style>
