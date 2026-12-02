<script setup lang="ts">
import { computed } from 'vue'
import type { Place, WeatherReport } from '@/api/types'
import { flag, placeSubtitle } from '@/lib/place'
import { formatTemp } from '@/lib/units'
import { describeWeather } from '@/lib/weather-codes'
import { useSettingsStore } from '@/stores/settings'

const { place, report } = defineProps<{ place: Place; report: WeatherReport }>()
const settings = useSettingsStore()

const info = computed(() => describeWeather(report.current.weatherCode, report.current.isDay))
const today = computed(() => report.daily[0])
const localTime = computed(() => report.current.time.slice(11, 16))
</script>

<template>
  <section class="hero card" :class="[`mood-${info.mood}`, { night: !report.current.isDay }]">
    <div class="top">
      <div>
        <h1>
          <span v-if="flag(place.countryCode)" class="flag" aria-hidden="true">{{
            flag(place.countryCode)
          }}</span>
          {{ place.name }}
        </h1>
        <p class="sub">
          {{
            placeSubtitle(place) || `${place.latitude.toFixed(2)}, ${place.longitude.toFixed(2)}`
          }}
          · local time {{ localTime }}
        </p>
      </div>
      <slot name="actions" />
    </div>

    <div class="main">
      <span class="icon" role="img" :aria-label="info.label">{{ info.icon }}</span>
      <div>
        <div class="temp">{{ formatTemp(report.current.temperature, settings.units) }}</div>
        <div class="label">{{ info.label }}</div>
      </div>
    </div>

    <p class="meta">
      Feels like {{ formatTemp(report.current.apparentTemperature, settings.units) }}
      <template v-if="today">
        · H {{ formatTemp(today.temperatureMax, settings.units) }} · L
        {{ formatTemp(today.temperatureMin, settings.units) }}
      </template>
    </p>
  </section>
</template>

<style scoped>
.hero {
  --hero-a: #4f8cff;
  --hero-b: #8fc2ff;
  position: relative;
  overflow: hidden;
  color: #fff;
  border: 0;
  padding: 24px;
  background: linear-gradient(135deg, var(--hero-a), var(--hero-b));
}
.mood-clear {
  --hero-a: #ff9a3c;
  --hero-b: #ffcf6b;
}
.mood-cloudy {
  --hero-a: #5b7fa8;
  --hero-b: #9db6d3;
}
.mood-fog {
  --hero-a: #7d8a99;
  --hero-b: #b7c1cc;
}
.mood-rain {
  --hero-a: #2f5d9e;
  --hero-b: #5b8fd1;
}
.mood-snow {
  --hero-a: #6f9fd8;
  --hero-b: #c8dcf2;
}
.mood-storm {
  --hero-a: #3a2f6b;
  --hero-b: #6a5aa8;
}
.night {
  --hero-a: #1c2a52;
  --hero-b: #3d4f86;
}
.top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}
h1 {
  font-size: 26px;
  font-weight: 700;
}
.flag {
  margin-right: 4px;
}
.sub {
  margin: 4px 0 0;
  opacity: 0.85;
  font-size: 14px;
}
.main {
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 20px 0 8px;
}
.icon {
  font-size: 72px;
  line-height: 1;
  filter: drop-shadow(0 6px 16px rgba(0, 0, 0, 0.2));
}
.temp {
  font-size: 72px;
  font-weight: 700;
  letter-spacing: -0.04em;
  line-height: 1;
}
.label {
  font-size: 18px;
  font-weight: 500;
  opacity: 0.95;
}
.meta {
  margin: 0;
  opacity: 0.9;
}
@media (max-width: 480px) {
  .icon,
  .temp {
    font-size: 56px;
  }
}
</style>
