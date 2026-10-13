<script setup lang="ts">
import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  option: EChartsOption
  height?: string
}>(), {
  height: '300px'
})

const chartRef = ref<HTMLDivElement>()
let chart: echarts.ECharts | null = null
let resizeObserver: ResizeObserver | null = null
let rafId: number | null = null

function initChart() {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value)
  chart.setOption(props.option, true)

  resizeObserver = new ResizeObserver(() => {
    if (rafId) cancelAnimationFrame(rafId)
    rafId = requestAnimationFrame(() => chart?.resize())
  })
  resizeObserver.observe(chartRef.value)
}

watch(
  () => props.option,
  (val) => chart?.setOption(val, true),
  { deep: false, flush: 'post' }
)

onMounted(initChart)

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
  resizeObserver?.disconnect()
  resizeObserver = null
  chart?.dispose()
  chart = null
})
</script>

<template>
  <div
    ref="chartRef"
    class="base-chart"
    :style="{ width: '100%', height: props.height }"
  />
</template>