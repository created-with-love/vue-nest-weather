<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import AirQualityCard from '@/components/AirQualityCard.vue'
import CurrentWeather from '@/components/CurrentWeather.vue'
import DailyForecast from '@/components/DailyForecast.vue'
import FavoriteButton from '@/components/FavoriteButton.vue'
import HourlyChart from '@/components/HourlyChart.vue'
import WeatherDetails from '@/components/WeatherDetails.vue'
import { useWeather } from '@/composables/useWeather'
import { placeFromQuery } from '@/lib/place'
import { usePlacesStore } from '@/stores/places'

const route = useRoute()
const places = usePlacesStore()

// Місто живе в URL: сторінку можна оновити або поділитися посиланням.
const place = computed(() => placeFromQuery(route.query))
const { data: report, loading, error, refresh } = useWeather(place)

// Записуємо в «нещодавні» лише після успішного завантаження прогнозу.
watch(report, (r) => {
  if (r && place.value) void places.addRecent(place.value).catch(() => {})
})

watch(
  place,
  (p) => {
    document.title = p ? `${p.name} · Skyline` : 'Skyline'
  },
  { immediate: true },
)
</script>

<template>
  <div class="container page">
    <div v-if="!place" class="card">
      <h1>Unknown location</h1>
      <p class="muted">
        The link is missing coordinates. <RouterLink to="/">Search for a city</RouterLink> instead.
      </p>
    </div>

    <div v-else-if="error" class="card">
      <h1>{{ place.name }}</h1>
      <p class="error-box" role="alert">{{ error }}</p>
      <button type="button" class="btn" @click="refresh">Try again</button>
    </div>

    <div v-else-if="loading || !report" class="layout" aria-busy="true">
      <div class="skeleton hero-skeleton" />
      <div class="skeleton" style="height: 300px" />
      <div class="skeleton" style="height: 360px" />
    </div>

    <div v-else class="layout">
      <CurrentWeather :place :report>
        <template #actions><FavoriteButton :place /></template>
      </CurrentWeather>
      <HourlyChart :hours="report.hourly" />
      <div class="split">
        <DailyForecast :days="report.daily" :today="report.current.time.slice(0, 10)" />
        <AirQualityCard v-if="report.airQuality" :air="report.airQuality" />
      </div>
      <WeatherDetails :report />
    </div>
  </div>
</template>

<style scoped>
.page {
  padding-top: 24px;
  padding-bottom: 48px;
}
.layout {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.split {
  display: grid;
  grid-template-columns: 1.6fr 1fr;
  gap: 16px;
  align-items: start;
}
.hero-skeleton {
  height: 240px;
}
h1 {
  font-size: 24px;
  margin-bottom: 12px;
}
.error-box {
  margin-bottom: 12px;
}
@media (max-width: 860px) {
  .split {
    grid-template-columns: 1fr;
  }
}
</style>
