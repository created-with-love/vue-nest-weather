<script setup lang="ts">
import { computed, ref, useId, useTemplateRef } from 'vue'
import type { SearchResult } from '@/api/types'
import { useCitySearch } from '@/composables/useCitySearch'
import { flag, placeSubtitle } from '@/lib/place'

const { placeholder = 'Search for a city…', autofocus = false } = defineProps<{
  placeholder?: string
  autofocus?: boolean
}>()
const emit = defineEmits<{ select: [place: SearchResult] }>()

const query = ref('')
const open = ref(false)
const active = ref(-1)
const { results, loading, error } = useCitySearch(query)
const listId = useId()

const root = useTemplateRef<HTMLElement>('root')

const showDropdown = computed(() => open.value && query.value.trim().length >= 2)

function onInput() {
  open.value = true
  active.value = -1
}

function choose(place: SearchResult | undefined) {
  if (!place) return
  emit('select', place)
  query.value = ''
  open.value = false
  active.value = -1
}

/** Закриваємо, лише коли фокус пішов за межі компонента. */
function onFocusOut(e: FocusEvent) {
  if (!root.value?.contains(e.relatedTarget as Node | null)) open.value = false
}

function onKeydown(e: KeyboardEvent) {
  const n = results.value.length
  if (e.key === 'ArrowDown' && n) {
    e.preventDefault()
    open.value = true
    active.value = (active.value + 1) % n
  } else if (e.key === 'ArrowUp' && n) {
    e.preventDefault()
    active.value = (active.value - 1 + n) % n
  } else if (e.key === 'Enter') {
    e.preventDefault()
    choose(results.value[active.value >= 0 ? active.value : 0])
  } else if (e.key === 'Escape') {
    open.value = false
  }
}
</script>

<template>
  <div ref="root" class="search" @focusout="onFocusOut">
    <span class="icon" aria-hidden="true">🔍</span>
    <input
      v-model="query"
      type="search"
      role="combobox"
      autocomplete="off"
      spellcheck="false"
      :placeholder
      :autofocus
      aria-label="Search for a city"
      aria-autocomplete="list"
      :aria-expanded="showDropdown"
      :aria-controls="listId"
      :aria-activedescendant="active >= 0 ? `${listId}-${active}` : undefined"
      @input="onInput"
      @focus="open = true"
      @keydown="onKeydown"
    />
    <span v-if="loading" class="spinner" aria-hidden="true" />

    <div v-if="showDropdown" class="dropdown">
      <ul v-if="results.length" :id="listId" role="listbox">
        <li
          v-for="(place, i) in results"
          :id="`${listId}-${i}`"
          :key="place.id"
          role="option"
          :aria-selected="i === active"
          :class="{ active: i === active }"
          @mousedown.prevent="choose(place)"
          @mouseenter="active = i"
        >
          <span class="flag">{{ flag(place.countryCode) || '📍' }}</span>
          <span class="name">{{ place.name }}</span>
          <span class="sub">{{ placeSubtitle(place) }}</span>
        </li>
      </ul>
      <p v-else-if="error" class="state error">{{ error }}</p>
      <p v-else-if="!loading" class="state">No cities found for “{{ query.trim() }}”</p>
      <p v-else class="state">Searching…</p>
    </div>
  </div>
</template>

<style scoped>
.search {
  position: relative;
  width: 100%;
}
input {
  width: 100%;
  height: 48px;
  padding: 0 44px 0 44px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface-solid);
  box-shadow: var(--shadow);
  outline: none;
  transition:
    border-color 0.15s,
    box-shadow 0.15s;
}
input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 4px var(--primary-soft);
}
input::-webkit-search-cancel-button {
  display: none;
}
.icon {
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 15px;
  opacity: 0.7;
  pointer-events: none;
}
.spinner {
  position: absolute;
  right: 16px;
  top: 50%;
  width: 16px;
  height: 16px;
  margin-top: -8px;
  border: 2px solid var(--primary-soft);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.dropdown {
  position: absolute;
  z-index: 20;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  background: var(--surface-solid);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow);
  overflow: hidden;
}
ul {
  list-style: none;
  margin: 0;
  padding: 6px;
  max-height: 340px;
  overflow-y: auto;
}
li {
  display: grid;
  grid-template-columns: 28px 1fr;
  grid-template-rows: auto auto;
  column-gap: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  cursor: pointer;
}
li.active {
  background: var(--primary-soft);
}
.flag {
  grid-row: span 2;
  font-size: 20px;
  align-self: center;
}
.name {
  font-weight: 600;
}
.sub {
  font-size: 13px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.state {
  margin: 0;
  padding: 14px 16px;
  color: var(--text-muted);
}
.state.error {
  color: var(--danger);
}
</style>
