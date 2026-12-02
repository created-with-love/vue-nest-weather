<script setup lang="ts">
import { computed } from 'vue'
import type { DailyPoint } from '@/api/types'
import { dayLabel } from '@/lib/time'
import { formatTemp } from '@/lib/units'
import { describeWeather } from '@/lib/weather-codes'
import { useSettingsStore } from '@/stores/settings'

const { days, today } = defineProps<{ days: DailyPoint[]; today: string }>()
const settings = useSettingsStore()

// Спільна шкала для смужок діапазону температур за тиждень.
const range = computed(() => {
  const min = Math.min(...days.map((d) => d.temperatureMin))
  const max = Math.max(...days.map((d) => d.temperatureMax))
  return { min, span: Math.max(1, max - min) }
})

const bar = (d: DailyPoint) => ({
  left: `${((d.temperatureMin - range.value.min) / range.value.span) * 100}%`,
  width: `${((d.temperatureMax - d.temperatureMin) / range.value.span) * 100}%`,
})
</script>

<template>
  <section class="card">
    <h2 class="card-title">7-day forecast</h2>
    <ul>
      <li v-for="d in days" :key="d.date">
        <span class="day">{{ dayLabel(d.date, today) }}</span>
        <span
          class="icon"
          role="img"
          :aria-label="describeWeather(d.weatherCode).label"
          :title="describeWeather(d.weatherCode).label"
        >
          {{ describeWeather(d.weatherCode).icon }}
        </span>
        <span class="rain">{{
          d.precipitationProbability ? `💧${d.precipitationProbability}%` : ''
        }}</span>
        <span class="min">{{ formatTemp(d.temperatureMin, settings.units) }}</span>
        <span class="track" aria-hidden="true"><span class="fill" :style="bar(d)" /></span>
        <span class="max">{{ formatTemp(d.temperatureMax, settings.units) }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
li {
  display: grid;
  grid-template-columns: 84px 32px 52px 40px 1fr 40px;
  align-items: center;
  gap: 8px;
  padding: 10px 0;
  border-top: 1px solid var(--border);
}
li:first-child {
  border-top: 0;
}
.day {
  font-weight: 600;
}
.icon {
  font-size: 22px;
  text-align: center;
}
.rain {
  font-size: 13px;
  color: var(--cool);
  white-space: nowrap;
}
.min {
  color: var(--text-muted);
  text-align: right;
}
.max {
  font-weight: 600;
}
.track {
  position: relative;
  height: 6px;
  border-radius: 3px;
  background: var(--surface-muted);
}
.fill {
  position: absolute;
  top: 0;
  bottom: 0;
  min-width: 6px;
  border-radius: 3px;
  background: linear-gradient(90deg, var(--cool), var(--warm));
}
@media (max-width: 480px) {
  li {
    grid-template-columns: 72px 26px 48px 32px 1fr 32px;
    gap: 6px;
    font-size: 15px;
  }
  .rain {
    font-size: 12px;
  }
}
</style>
