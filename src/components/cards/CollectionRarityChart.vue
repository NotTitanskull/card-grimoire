<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { getCssVar } from 'quasar'

/** @typedef {import('../../models/collectionStats.js').RarityCount} RarityCount */

const props = defineProps({
  rarityCounts: {
    type: /** @type {import('vue').PropType<RarityCount[]>} */ (Array),
    required: true,
  },
})

const canvas = ref(/** @type {HTMLCanvasElement | null} */ (null))
const chartError = ref(false)
const chartLabel = computed(() =>
  props.rarityCounts.map(({ label, copies }) => `${label}: ${copies}`).join(', '),
)

/** @type {import('chart.js').Chart<'bar', number[], string> | undefined} */
let chart

onMounted(async () => {
  try {
    const { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip } =
      await import('chart.js')
    if (!canvas.value) return

    Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip)
    chart = new Chart(canvas.value, {
      type: 'bar',
      data: {
        labels: props.rarityCounts.map(({ label }) => label),
        datasets: [
          {
            label: 'Copies',
            data: props.rarityCounts.map(({ copies }) => copies),
            backgroundColor: getCssVar('primary') ?? undefined,
            borderRadius: 4,
            maxBarThickness: 22,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        maintainAspectRatio: false,
        animation: false,
        scales: {
          x: { beginAtZero: true, ticks: { precision: 0 } },
          y: { grid: { display: false }, ticks: { autoSkip: false } },
        },
      },
    })
  } catch {
    chartError.value = true
  }
})

watch(
  () => props.rarityCounts,
  (counts) => {
    if (!chart) return
    chart.data.labels = counts.map(({ label }) => label)
    chart.data.datasets[0].data = counts.map(({ copies }) => copies)
    chart.update()
  },
)

onBeforeUnmount(() => chart?.destroy())
</script>

<template>
  <div class="rarity-chart-panel">
    <h2 class="text-subtitle1 text-weight-bold q-mt-none q-mb-sm">Copies by rarity</h2>
    <ul v-if="chartError" class="q-ma-none q-pl-lg">
      <li v-for="{ label, copies } in rarityCounts" :key="label">{{ label }} · {{ copies }}</li>
    </ul>
    <div v-else class="rarity-chart" :style="{ '--rarity-count': rarityCounts.length }">
      <canvas ref="canvas" role="img" :aria-label="`Copies by rarity. ${chartLabel}`" />
    </div>
  </div>
</template>

<style scoped>
.rarity-chart-panel {
  padding: 0.75rem 1rem;
  border-top: 1px solid var(--surface-border);
}

.rarity-chart {
  position: relative;
  height: calc(2rem + 2rem * var(--rarity-count));
}
</style>
