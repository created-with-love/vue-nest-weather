<script setup lang="ts">
import { computed } from 'vue'
import type { WeatherReport } from '@/api/types'
import { daylight, hourLabel } from '@/lib/time'
import { compassDirection, formatPrecip, formatPressure, formatWind } from '@/lib/units'
import { useSettingsStore } from '@/stores/settings'

const { report } = defineProps<{ report: WeatherReport }>()
const settings = useSettingsStore()

const uvLabel = (uv: number) =>
  uv < 3 ? 'Low' : uv < 6 ? 'Moderate' : uv < 8 ? 'High' : uv < 11 ? 'Very high' : 'Extreme'

const items = computed(() => {
  const c = report.current
  const today = report.daily[0]
  const u = settings.units
  return [
    {
      icon: '💨',
      label: 'Wind',
      value: formatWind(c.windSpeed, u),
      hint: `${compassDirection(c.windDirection)} · gusts ${formatWind(c.windGusts, u)}`,
      arrow: c.windDirection,
    },
    {
      icon: '💧',
      label: 'Humidity',
      value: `${Math.round(c.humidity)}%`,
      hint: `Cloud cover ${Math.round(c.cloudCover)}%`,
    },
    { icon: '🌡️', label: 'Pressure', value: formatPressure(c.pressure, u), hint: 'At sea level' },
    {
      icon: '🌧️',
      label: 'Precipitation',
      value: formatPrecip(today?.precipitationSum ?? c.precipitation, u),
      hint: 'Expected today',
    },
    ...(today
      ? [
          {
            icon: '🌅',
            label: 'Sunrise',
            value: hourLabel(today.sunrise),
            hint: `Sunset ${hourLabel(today.sunset)}`,
          },
          {
            icon: '🕒',
            label: 'Daylight',
            value: daylight(today.sunrise, today.sunset),
            hint: 'Sunrise to sunset',
          },
        ]
      : []),
    ...(today?.uvIndexMax != null
      ? [
          {
            icon: '🕶️',
            label: 'UV index',
            value: today.uvIndexMax.toFixed(1),
            hint: `${uvLabel(today.uvIndexMax)} today`,
          },
        ]
      : []),
    {
      icon: '⛰️',
      label: 'Elevation',
      value: `${Math.round(u === 'imperial' ? report.elevation * 3.281 : report.elevation)} ${u === 'imperial' ? 'ft' : 'm'}`,
      hint: report.timezone,
    },
  ]
})
</script>

<template>
  <section class="grid" aria-label="Weather details">
    <div v-for="item in items" :key="item.label" class="card tile">
      <div class="label">
        <span aria-hidden="true">{{ item.icon }}</span> {{ item.label }}
      </div>
      <div class="value">
        {{ item.value }}
        <span
          v-if="item.arrow !== undefined"
          class="arrow"
          aria-hidden="true"
          :style="{ transform: `rotate(${item.arrow + 180}deg)` }"
          >↑</span
        >
      </div>
      <div class="hint">{{ item.hint }}</div>
    </div>
  </section>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 12px;
}
.tile {
  padding: 16px;
}
.label {
  font-size: 13px;
  color: var(--text-muted);
  font-weight: 500;
}
.value {
  margin: 6px 0 2px;
  font-size: 22px;
  font-weight: 700;
}
.arrow {
  display: inline-block;
  margin-left: 4px;
  font-size: 18px;
  color: var(--primary);
}
.hint {
  font-size: 13px;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
