<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import type { SearchResult } from '@/api/types'
import { placeRoute } from '@/lib/place'
import { useAuthStore } from '@/stores/auth'
import SearchBox from './SearchBox.vue'
import UnitsToggle from './UnitsToggle.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const openPlace = (p: SearchResult) => router.push(placeRoute(p))

async function logout() {
  await auth.logout()
  if (route.meta.requiresAuth) await router.push({ name: 'home' })
}
</script>

<template>
  <header class="header">
    <div class="container bar">
      <RouterLink to="/" class="brand" aria-label="Home">
        <span class="logo" aria-hidden="true">⛅</span>
        <span>Skyline</span>
      </RouterLink>

      <div v-if="route.name !== 'home'" class="search">
        <SearchBox placeholder="Search city…" @select="openPlace" />
      </div>

      <nav class="actions">
        <UnitsToggle />
        <template v-if="auth.ready">
          <template v-if="auth.user">
            <span class="email" :title="auth.user.email">{{ auth.user.email }}</span>
            <button type="button" class="btn btn-ghost" @click="logout">Sign out</button>
          </template>
          <RouterLink
            v-else
            class="btn"
            :to="{ name: 'login', query: { redirect: route.fullPath } }"
          >
            Sign in
          </RouterLink>
        </template>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 30;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  background: color-mix(in srgb, var(--bg) 70%, transparent);
  border-bottom: 1px solid var(--border);
}
.bar {
  display: flex;
  align-items: center;
  gap: 16px;
  height: 64px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  font-size: 18px;
  color: var(--text);
}
.brand:hover {
  text-decoration: none;
}
.logo {
  font-size: 24px;
}
.search {
  flex: 1;
  max-width: 420px;
}
.search :deep(input) {
  height: 40px;
  box-shadow: none;
}
.actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}
.email {
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  color: var(--text-muted);
}

@media (max-width: 720px) {
  .bar {
    flex-wrap: wrap;
    height: auto;
    padding-top: 10px;
    padding-bottom: 10px;
    row-gap: 10px;
  }
  .search {
    order: 3;
    flex-basis: 100%;
    max-width: none;
  }
  .email {
    display: none;
  }
  .brand span:last-child {
    display: none;
  }
}
</style>
