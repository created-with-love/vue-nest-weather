<script setup lang="ts">
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartDataset,
  type ChartOptions,
} from 'chart.js'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Bar } from 'vue-chartjs'
import type { HourlyPoint } from '@/api/types'
import { hourLabel } from '@/lib/time'
import { formatTemp, toFahrenheit } from '@/lib/units'
import { describeWeather } from '@/lib/weather-codes'
import { useSettingsStore } from '@/stores/settings'

ChartJS.register(
  LineController,
  BarController,
  LineElement,
  BarElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
)

const { hours } = defineProps<{ hours: HourlyPoint[] }>()
const settings = useSettingsStore()

// Кольори з CSS-змінних, щоб графік відповідав світлій/темній темі.
const palette = ref(readPalette())
let media: MediaQueryList | undefined
const updatePalette = () => (palette.value = readPalette())
onMounted(() => {
  media = window.matchMedia('(prefers-color-scheme: dark)')
  media.addEventListener('change', updatePalette)
})
onUnmounted(() => media?.removeEventListener('change', updatePalette))

function readPalette() {
  const css = typeof window === 'undefined' ? null : getComputedStyle(document.documentElement)
  const v = (name: string, fallback: string) => css?.getPropertyValue(name).trim() || fallback
  return {
    warm: v('--warm', '#f08a24'),
    cool: v('--cool', '#3b82f6'),
    muted: v('--text-muted', '#5b6b85'),
    grid: v('--border', '#ddd'),
  }
}

const temps = computed(() =>
  hours.map((h) =>
    Math.round(settings.units === 'imperial' ? toFahrenheit(h.temperature) : h.temperature),
  ),
)

// Мішаний графік: тип 'bar', а лінія температури — датасет з type: 'line' (Chart.js це підтримує).
const data = computed<ChartData<'bar', number[]>>(() => ({
  labels: hours.map((h) => hourLabel(h.time)),
  datasets: [
    {
      type: 'line',
      label: 'Temperature',
      data: temps.value,
      yAxisID: 'temp',
      borderColor: palette.value.warm,
      backgroundColor: `${palette.value.warm}22`,
      fill: true,
      tension: 0.35,
      pointRadius: 0,
      pointHoverRadius: 5,
      borderWidth: 2.5,
    } as unknown as ChartDataset<'bar', number[]>,
    {
      type: 'bar',
      label: 'Chance of rain',
      data: hours.map((h) => h.precipitationProbability ?? 0),
      yAxisID: 'rain',
      backgroundColor: `${palette.value.cool}55`,
      borderRadius: 4,
      barPercentage: 0.6,
    },
  ],
}))

const options = computed<ChartOptions<'bar'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  animation: { duration: 400 },
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx) =>
          ctx.dataset.yAxisID === 'rain'
            ? ` Rain: ${ctx.parsed.y}%`
            : ` ${ctx.parsed.y}°${settings.units === 'imperial' ? 'F' : 'C'}`,
      },
    },
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { color: palette.value.muted, maxRotation: 0, autoSkipPadding: 12 },
    },
    temp: {
      position: 'left',
      grid: { color: palette.value.grid },
      ticks: { color: palette.value.muted, callback: (v) => `${v}°` },
      grace: '10%',
    },
    rain: { position: 'right', min: 0, max: 100, display: false },
  },
}))
</script>

<template>
  <section class="card">
    <h2 class="card-title">Next 24 hours</h2>
    <ol class="strip">
      <li v-for="h in hours" :key="h.time">
        <span class="time">{{ hourLabel(h.time) }}</span>
        <span class="icon" role="img" :aria-label="describeWeather(h.weatherCode, h.isDay).label">
          {{ describeWeather(h.weatherCode, h.isDay).icon }}
        </span>
        <span class="t">{{ formatTemp(h.temperature, settings.units) }}</span>
        <span class="rain" :class="{ none: !h.precipitationProbability }"
          >💧{{ h.precipitationProbability ?? 0 }}%</span
        >
      </li>
    </ol>
    <div class="chart" role="img" aria-label="Temperature and chance of rain for the next 24 hours">
      <Bar :data :options />
    </div>
  </section>
</template>

<style scoped>
.strip {
  display: flex;
  gap: 4px;
  list-style: none;
  margin: 0 -4px 12px;
  padding: 0 0 8px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: thin;
}
li {
  flex: 0 0 64px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 8px 4px;
  border-radius: var(--radius-sm);
  scroll-snap-align: start;
}
li:first-child {
  background: var(--primary-soft);
}
.time {
  font-size: 13px;
  color: var(--text-muted);
}
.icon {
  font-size: 24px;
}
.t {
  font-weight: 600;
}
.rain {
  font-size: 12px;
  color: var(--cool);
}
.rain.none {
  opacity: 0.35;
}
.chart {
  position: relative;
  height: 180px;
}
</style>
