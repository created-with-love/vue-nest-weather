<script setup lang="ts">
import { computed } from 'vue'
import type { AirQuality } from '@/api/types'
import { europeanAqiLevel } from '@/lib/aqi'

const { air } = defineProps<{ air: AirQuality }>()

const level = computed(() => (air.europeanAqi == null ? null : europeanAqiLevel(air.europeanAqi)))
const pollutants = computed(() =>
  [
    { label: 'PM2.5', value: air.pm2_5 },
    { label: 'PM10', value: air.pm10 },
    { label: 'O₃', value: air.ozone },
    { label: 'NO₂', value: air.nitrogenDioxide },
  ].filter((p) => p.value != null),
)
</script>

<template>
  <section class="card">
    <h2 class="card-title">Air quality</h2>
    <div v-if="level" class="head">
      <span class="badge" :class="level.tone">{{ air.europeanAqi }}</span>
      <div>
        <div class="level">{{ level.label }}</div>
        <div class="muted small">European AQI</div>
      </div>
    </div>
    <p v-else class="muted">No air quality data for this location.</p>
    <dl v-if="pollutants.length">
      <div v-for="p in pollutants" :key="p.label">
        <dt>{{ p.label }}</dt>
        <dd>{{ Math.round(p.value!) }} <span class="muted small">μg/m³</span></dd>
      </div>
    </dl>
  </section>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}
.badge {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: 14px;
  font-weight: 700;
  font-size: 20px;
  color: #fff;
}
.good {
  background: #2bb673;
}
.fair {
  background: #8bc34a;
}
.moderate {
  background: #f2b01e;
}
.poor {
  background: #f07b24;
}
.very-poor {
  background: #e0453a;
}
.extreme {
  background: #8e2b8e;
}
.level {
  font-weight: 700;
  font-size: 18px;
}
.small {
  font-size: 13px;
}
dl {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin: 0;
}
dl > div {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--surface-muted);
}
dt {
  font-size: 13px;
  color: var(--text-muted);
}
dd {
  margin: 0;
  font-weight: 600;
}
</style>
