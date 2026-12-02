<script setup lang="ts">
import type { Place } from '@/api/types'
import { useWeather } from '@/composables/useWeather'
import { flag, placeRoute, placeSubtitle } from '@/lib/place'
import { formatTemp } from '@/lib/units'
import { describeWeather } from '@/lib/weather-codes'
import { useSettingsStore } from '@/stores/settings'

const { place, removable = false } = defineProps<{ place: Place; removable?: boolean }>()
defineEmits<{ remove: [] }>()
const settings = useSettingsStore()
// Кожна картка тягне свій прогноз; бекенд кешує, тож це дешево.
const { data, error } = useWeather(() => place)
</script>

<template>
  <article class="card place">
    <RouterLink :to="placeRoute(place)" class="link" :aria-label="`${place.name} weather`" />
    <div class="head">
      <div class="name">
        <span v-if="flag(place.countryCode)" aria-hidden="true">{{ flag(place.countryCode) }}</span>
        {{ place.name }}
      </div>
      <div class="sub">{{ placeSubtitle(place) }}</div>
    </div>
    <div v-if="data" class="now">
      <span
        class="icon"
        role="img"
        :aria-label="describeWeather(data.current.weatherCode, data.current.isDay).label"
      >
        {{ describeWeather(data.current.weatherCode, data.current.isDay).icon }}
      </span>
      <span class="temp">{{ formatTemp(data.current.temperature, settings.units) }}</span>
    </div>
    <div v-else-if="error" class="muted small">Unavailable</div>
    <div v-else class="skeleton line" />
    <div v-if="data?.daily[0]" class="muted small">
      {{ describeWeather(data.current.weatherCode).label }} · H
      {{ formatTemp(data.daily[0].temperatureMax, settings.units) }} L
      {{ formatTemp(data.daily[0].temperatureMin, settings.units) }}
    </div>
    <button
      v-if="removable"
      type="button"
      class="remove"
      :aria-label="`Remove ${place.name} from favorites`"
      @click="$emit('remove')"
    >
      ×
    </button>
  </article>
</template>

<style scoped>
.place {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 10px;
  color: var(--text);
  transition:
    transform 0.15s,
    box-shadow 0.15s;
}
.place:hover {
  transform: translateY(-2px);
}
/* Уся картка клікабельна, а кнопка видалення лежить поверх посилання (не всередині <a>). */
.link {
  position: absolute;
  inset: 0;
  border-radius: inherit;
}
.name {
  font-weight: 700;
  padding-right: 24px;
}
.sub {
  font-size: 13px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.now {
  display: flex;
  align-items: center;
  gap: 10px;
}
.icon {
  font-size: 34px;
}
.temp {
  font-size: 34px;
  font-weight: 700;
  letter-spacing: -0.03em;
}
.small {
  font-size: 13px;
}
.line {
  height: 40px;
}
.remove {
  position: absolute;
  z-index: 1;
  top: 10px;
  right: 10px;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--text-muted);
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}
.remove:hover {
  background: var(--surface-muted);
  color: var(--danger);
}
</style>
