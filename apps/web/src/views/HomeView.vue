<script setup lang="ts">
import { useRouter } from 'vue-router'
import type { Place, SearchResult } from '@/api/types'
import PlaceCard from '@/components/PlaceCard.vue'
import SearchBox from '@/components/SearchBox.vue'
import { useGeolocation } from '@/composables/useGeolocation'
import { flag, placeKey, placeRoute } from '@/lib/place'
import { useAuthStore } from '@/stores/auth'
import { usePlacesStore } from '@/stores/places'

const router = useRouter()
const auth = useAuthStore()
const places = usePlacesStore()
const geo = useGeolocation()

const SUGGESTED: Place[] = [
  { name: 'Kyiv', country: 'Ukraine', countryCode: 'UA', latitude: 50.4547, longitude: 30.5238 },
  { name: 'Lviv', country: 'Ukraine', countryCode: 'UA', latitude: 49.8383, longitude: 24.0232 },
  {
    name: 'London',
    country: 'United Kingdom',
    countryCode: 'GB',
    latitude: 51.5085,
    longitude: -0.1257,
  },
  {
    name: 'New York',
    country: 'United States',
    countryCode: 'US',
    latitude: 40.7143,
    longitude: -74.006,
  },
  { name: 'Tokyo', country: 'Japan', countryCode: 'JP', latitude: 35.6895, longitude: 139.6917 },
]

const openPlace = (p: Place | SearchResult) => router.push(placeRoute(p))

async function useMyLocation() {
  const coords = await geo.locate()
  if (coords) await openPlace({ name: 'My location', ...coords })
}

async function removeFavorite(p: Place) {
  await places.toggleFavorite(p).catch(() => {})
}
</script>

<template>
  <div class="container page">
    <section class="intro">
      <h1>Weather, anywhere.</h1>
      <p class="muted">
        Live conditions, a 24-hour chart, a 7-day forecast and air quality for any city in the
        world.
      </p>
      <div class="search-row">
        <SearchBox autofocus @select="openPlace" />
        <button
          type="button"
          class="btn locate"
          :disabled="geo.locating.value"
          @click="useMyLocation"
        >
          <span aria-hidden="true">📍</span> {{ geo.locating.value ? 'Locating…' : 'My location' }}
        </button>
      </div>
      <p v-if="geo.error.value" class="error-box" role="alert">{{ geo.error.value }}</p>
      <div class="chips" aria-label="Popular cities">
        <RouterLink v-for="p in SUGGESTED" :key="p.name" class="chip" :to="placeRoute(p)">
          {{ flag(p.countryCode) }} {{ p.name }}
        </RouterLink>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <h2>Favorites</h2>
      </div>
      <div v-if="auth.isLoggedIn && places.favorites.length" class="grid">
        <PlaceCard
          v-for="p in places.favorites"
          :key="p.id"
          :place="p"
          removable
          @remove="removeFavorite(p)"
        />
      </div>
      <div v-else-if="auth.isLoggedIn && places.loading" class="grid">
        <div v-for="i in 3" :key="i" class="skeleton tile" />
      </div>
      <div v-else class="card empty">
        <template v-if="auth.isLoggedIn">
          No favorites yet — open a city and press <b>☆ Save</b>.
        </template>
        <template v-else>
          <RouterLink :to="{ name: 'login' }">Sign in</RouterLink> or
          <RouterLink :to="{ name: 'register' }">create an account</RouterLink> to keep favorite
          cities in sync across devices.
        </template>
      </div>
    </section>

    <section v-if="places.recent.length" class="section">
      <div class="section-head">
        <h2>Recently viewed</h2>
        <button type="button" class="btn btn-ghost" @click="places.clearRecent().catch(() => {})">
          Clear
        </button>
      </div>
      <div class="chips">
        <RouterLink v-for="p in places.recent" :key="placeKey(p)" class="chip" :to="placeRoute(p)">
          {{ flag(p.countryCode) || '📍' }} {{ p.name }}
        </RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.page {
  padding-top: 48px;
  padding-bottom: 48px;
}
.intro {
  max-width: 680px;
  margin: 0 auto 48px;
  text-align: center;
}
h1 {
  font-size: clamp(32px, 6vw, 48px);
  font-weight: 800;
  letter-spacing: -0.03em;
}
.intro > p {
  margin: 12px 0 24px;
  font-size: 17px;
}
.search-row {
  display: flex;
  gap: 8px;
  text-align: left;
}
.locate {
  height: 48px;
}
.error-box {
  margin: 12px 0 0;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
  margin-top: 16px;
}
.chip {
  padding: 6px 14px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--text);
  font-size: 14px;
}
.chip:hover {
  text-decoration: none;
  border-color: var(--primary);
}
.section {
  margin-top: 32px;
}
.section .chips {
  justify-content: flex-start;
  margin-top: 0;
}
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
h2 {
  font-size: 20px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
}
.tile {
  height: 150px;
}
.empty {
  color: var(--text-muted);
}
@media (max-width: 560px) {
  .page {
    padding-top: 24px;
  }
  .search-row {
    flex-direction: column;
  }
}
</style>
