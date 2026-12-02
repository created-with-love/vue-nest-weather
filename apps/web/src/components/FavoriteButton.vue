<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Place } from '@/api/types'
import { useAuthStore } from '@/stores/auth'
import { usePlacesStore } from '@/stores/places'

const { place } = defineProps<{ place: Place }>()
const auth = useAuthStore()
const places = usePlacesStore()
const router = useRouter()
const route = useRoute()
const busy = ref(false)
const error = ref<string | null>(null)

const saved = computed(() => places.isFavorite(place))

async function toggle() {
  if (!auth.isLoggedIn) {
    await router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  busy.value = true
  error.value = null
  try {
    await places.toggleFavorite(place)
  } catch (err) {
    error.value = (err as Error).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="fav">
    <button
      type="button"
      class="btn"
      :disabled="busy"
      :aria-pressed="saved"
      :title="auth.isLoggedIn ? '' : 'Sign in to save favorite cities'"
      @click="toggle"
    >
      <span aria-hidden="true">{{ saved ? '★' : '☆' }}</span>
      {{ saved ? 'Saved' : 'Save' }}
    </button>
    <p v-if="error" class="err" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.fav {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}
.btn {
  background: rgba(255, 255, 255, 0.22);
  border-color: rgba(255, 255, 255, 0.35);
  color: #fff;
}
.btn:hover {
  background: rgba(255, 255, 255, 0.32);
}
.btn[aria-pressed='true'] span {
  color: #ffd54a;
}
.err {
  margin: 0;
  max-width: 220px;
  font-size: 13px;
  text-align: right;
}
</style>
