<script setup lang="ts">
import { useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()
</script>

<template>
  <div class="toggle" role="group" aria-label="Temperature units">
    <button
      v-for="u in ['metric', 'imperial'] as const"
      :key="u"
      type="button"
      :aria-pressed="settings.units === u"
      :class="{ on: settings.units === u }"
      @click="settings.setUnits(u)"
    >
      {{ u === 'metric' ? '°C' : '°F' }}
    </button>
  </div>
</template>

<style scoped>
.toggle {
  display: inline-flex;
  padding: 3px;
  border-radius: 999px;
  background: var(--surface-muted);
  border: 1px solid var(--border);
}
button {
  border: 0;
  background: transparent;
  padding: 4px 10px;
  border-radius: 999px;
  cursor: pointer;
  font-weight: 600;
  font-size: 14px;
  color: var(--text-muted);
}
button.on {
  background: var(--surface-solid);
  color: var(--text);
  box-shadow: var(--shadow);
}
</style>
