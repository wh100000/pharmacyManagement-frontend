<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'
import { Refresh } from '@element-plus/icons-vue'
import BaseChart from '@/components/BaseChart.vue'
import {
  getKpi,
  getTrend,
  getFaultTop10,
  getAlerts,
  type DashboardKpi,
  type DashboardTrend,
  type FaultRankItem,
  type AlertItem,
  type AlertLevel
} from '@/api/dashboard'

// ===== 数据 =====
const kpi = ref<DashboardKpi | null>(null)
const trend = ref<DashboardTrend | null>(null)
const faultList = ref<FaultRankItem[]>([])
const alertList = ref<AlertItem[]>([])

// ===== loading =====
const kpiLoading = ref(false)
const trendLoading = ref(false)
const faultLoading = ref(false)
const alertLoading = ref(false)

// ===== 实时时钟 =====
const now = ref(new Date())
let timer: number | undefined

const formattedTime = computed(() => {
  const d = now.value
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
})

// ===== KPI 卡片配置 =====
const kpiCards = computed(() => {
  const k = kpi.value
  return [
    { label: '总设备数', value: k?.totalDevices ?? '--', unit: '台', icon: 'Monitor', color: '#00d4ff' },
    { label: '在线率', value: k ? k.onlineRate : '--', unit: '%', icon: 'Connection', color: '#67e0e3' },
    { label: '故障设备数', value: k?.faultDevices ?? '--', unit: '台', icon: 'Warning', color: '#ff6b6b' },
    { label: '今日处方量', value: k?.todayPrescriptions ?? '--', unit: '张', icon: 'Document', color: '#ffd66b' },
    { label: '总处方量', value: k?.totalPrescriptions ?? '--', unit: '张', icon: 'Files', color: '#a3e635' },
    { label: '平均修复时间', value: k?.avgRepairTime ?? '--', unit: 'h', icon: 'Timer', color: '#c084fc' }
  ]
})

// ===== 折线图：近7天设备/处方趋势（双轴） =====
const lineOption = computed<EChartsOption>(() => {
  const t = trend.value
  const dates = t?.dates ?? []
  const device = t?.deviceTrend ?? []
  const prescription = t?.prescriptionTrend ?? []
  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: { data: ['设备趋势', '处方趋势'], textStyle: { color: '#a3c0d6' }, top: 0, itemWidth: 12, itemHeight: 12 },
    grid: { left: 50, right: 55, top: 40, bottom: 30 },
    xAxis: {
      type: 'category',
      data: dates,
      axisLine: { lineStyle: { color: '#2c4a6e' } },
      axisLabel: { color: '#a3c0d6' }
    },
    yAxis: [
      {
        type: 'value',
        name: '设备数',
        nameTextStyle: { color: '#a3c0d6' },
        axisLabel: { color: '#a3c0d6' },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.08)' } }
      },
      {
        type: 'value',
        name: '处方量',
        nameTextStyle: { color: '#a3c0d6' },
        axisLabel: { color: '#a3c0d6' },
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: '设备趋势',
        type: 'line',
        smooth: true,
        data: device,
        itemStyle: { color: '#00d4ff' },
        areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(0,212,255,0.35)' },
          { offset: 1, color: 'rgba(0,212,255,0.02)' }
        ]) }
      },
      {
        name: '处方趋势',
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        data: prescription,
        itemStyle: { color: '#ffd66b' },
        areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(255,214,107,0.35)' },
          { offset: 1, color: 'rgba(255,214,107,0.02)' }
        ]) }
      }
    ]
  }
})

// ===== 柱状图：各药房设备分布（水平） =====
const barOption = computed<EChartsOption>(() => {
  const t = trend.value
  const data = t?.pharmacyDistribution ?? []
  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 10, right: 30, top: 20, bottom: 10, containLabel: true },
    xAxis: {
      type: 'value',
      axisLabel: { color: '#a3c0d6' },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.08)' } }
    },
    yAxis: {
      type: 'category',
      data: data.map((d) => d.name),
      axisLabel: { color: '#a3c0d6' },
      axisLine: { lineStyle: { color: '#2c4a6e' } }
    },
    series: [
      {
        type: 'bar',
        data: data.map((d) => d.value),
        barWidth: 12,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#1e6b8c' },
            { offset: 1, color: '#00d4ff' }
          ]),
          borderRadius: [0, 4, 4, 0]
        }
      }
    ]
  }
})

// ===== 饼图：设备状态分布 =====
const pieOption = computed<EChartsOption>(() => {
  const t = trend.value
  const data = t?.statusDistribution ?? []
  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, textStyle: { color: '#a3c0d6' } },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['50%', '45%'],
        data,
        label: { color: '#a3c0d6' },
        itemStyle: { borderColor: '#0f1b2d', borderWidth: 2 }
      }
    ]
  }
})

// ===== 故障排行颜色 =====
function rankColor(idx: number): string {
  const colors = ['#ff4d4f', '#ff7a45', '#faad14']
  return colors[idx] || '#00d4ff'
}

// ===== 告警 Tag 类型 =====
function alertTagType(level: AlertLevel): 'info' | 'warning' | 'danger' {
  return level
}

// 告警滚动动画时长（按条数）
const alertDuration = computed(() => `${Math.max(alertList.value.length * 2.5, 10)}s`)

// 拉取全部数据
async function fetchAll() {
  kpiLoading.value = true
  trendLoading.value = true
  faultLoading.value = true
  alertLoading.value = true

  const [kp, tr, ft, al] = await Promise.allSettled([
    getKpi(),
    getTrend(),
    getFaultTop10(),
    getAlerts()
  ])

  if (kp.status === 'fulfilled') kpi.value = kp.value
  if (tr.status === 'fulfilled') trend.value = tr.value
  if (ft.status === 'fulfilled') faultList.value = ft.value
  if (al.status === 'fulfilled') alertList.value = al.value

  kpiLoading.value = false
  trendLoading.value = false
  faultLoading.value = false
  alertLoading.value = false
}

onMounted(() => {
  fetchAll()
  timer = window.setInterval(() => {
    now.value = new Date()
  }, 1000)
})

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <div class="dashboard">
    <!-- 头部 -->
    <div class="dashboard-header">
      <div class="header-title">药房管理系统 · 可视化大屏</div>
      <div class="header-right">
        <span class="time">{{ formattedTime }}</span>
        <el-button
          :icon="Refresh"
          size="small"
          circle
          :loading="kpiLoading"
          @click="fetchAll"
        />
      </div>
    </div>

    <!-- KPI 指标卡 -->
    <el-row :gutter="16" class="kpi-row">
      <el-col v-for="card in kpiCards" :key="card.label" :xs="12" :sm="8" :md="4">
        <div v-loading="kpiLoading" class="kpi-card">
          <el-icon class="kpi-icon" :color="card.color" :size="32">
            <component :is="card.icon" />
          </el-icon>
          <div class="kpi-info">
            <div class="kpi-value" :style="{ color: card.color }">
              {{ card.value }}<span class="kpi-unit">{{ card.unit }}</span>
            </div>
            <div class="kpi-label">{{ card.label }}</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 折线图 + 饼图 -->
    <el-row :gutter="16" class="chart-row">
      <el-col :xs="24" :md="16">
        <div class="chart-card">
          <div class="chart-title">近7天设备 / 处方趋势</div>
          <div v-loading="trendLoading" class="chart-body">
            <BaseChart :option="lineOption" />
          </div>
        </div>
      </el-col>
      <el-col :xs="24" :md="8">
        <div class="chart-card">
          <div class="chart-title">设备状态分布</div>
          <div v-loading="trendLoading" class="chart-body">
            <BaseChart :option="pieOption" />
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 柱状图 + 排行榜 + 告警 -->
    <el-row :gutter="16" class="chart-row">
      <el-col :xs="24" :md="8">
        <div class="chart-card">
          <div class="chart-title">各药房设备分布</div>
          <div v-loading="trendLoading" class="chart-body">
            <BaseChart :option="barOption" />
          </div>
        </div>
      </el-col>

      <el-col :xs="24" :md="8">
        <div class="chart-card">
          <div class="chart-title">故障率 TOP10 药房</div>
          <div v-loading="faultLoading" class="rank-body">
            <div
              v-for="(item, idx) in faultList"
              :key="item.pharmacyName"
              class="rank-item"
            >
              <span class="rank-no" :class="'rank-' + (idx < 3 ? idx + 1 : 'normal')">
                {{ idx + 1 }}
              </span>
              <span class="rank-name">{{ item.pharmacyName }}</span>
              <el-progress
                :percentage="item.faultRate"
                :color="rankColor(idx)"
                :show-text="false"
                class="rank-bar"
              />
              <span class="rank-value">{{ item.faultRate }}%</span>
            </div>
            <el-empty v-if="!faultLoading && !faultList.length" description="暂无数据" />
          </div>
        </div>
      </el-col>

      <el-col :xs="24" :md="8">
        <div class="chart-card">
          <div class="chart-title">实时告警</div>
          <div v-loading="alertLoading" class="alert-body">
            <div v-if="alertList.length" class="alert-scroll">
              <div
                class="alert-list"
                :style="{ animationDuration: alertDuration }"
              >
                <div
                  v-for="(item, i) in [...alertList, ...alertList]"
                  :key="i"
                  class="alert-item"
                >
                  <el-tag :type="alertTagType(item.level)" size="small" effect="dark">
                    {{ item.type === 'device' ? '设备' : '库存' }}
                  </el-tag>
                  <span class="alert-title">{{ item.title }}</span>
                  <span class="alert-time">{{ item.time }}</span>
                </div>
              </div>
            </div>
            <el-empty v-else description="暂无告警" />
          </div>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.dashboard {
  min-height: 100%;
  padding: 16px;
  background: linear-gradient(180deg, #0b1426 0%, #0f1b2d 100%);
  display: flex;
  flex-direction: column;
  gap: 16px;
  color: #cfe8ff;
}

/* 头部 */
.dashboard-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  background: rgba(16, 33, 60, 0.6);
  border: 1px solid rgba(0, 212, 255, 0.2);
  border-radius: 8px;
}

.header-title {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 2px;
  background: linear-gradient(90deg, #00d4ff, #67e0e3, #ffd66b);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.time {
  font-size: 14px;
  color: #a3c0d6;
  font-variant-numeric: tabular-nums;
}

/* KPI 卡 */
.kpi-row {
  margin-bottom: 0;
}

.kpi-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 16px;
  background: rgba(16, 33, 60, 0.6);
  border: 1px solid rgba(0, 212, 255, 0.15);
  border-radius: 8px;
  transition: transform 0.2s, box-shadow 0.2s;
}

.kpi-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 212, 255, 0.15);
}

.kpi-icon {
  flex-shrink: 0;
}

.kpi-info {
  flex: 1;
  min-width: 0;
}

.kpi-value {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.kpi-unit {
  font-size: 13px;
  font-weight: 400;
  margin-left: 4px;
  opacity: 0.8;
}

.kpi-label {
  font-size: 13px;
  color: #a3c0d6;
  margin-top: 4px;
}

/* 图表卡 */
.chart-row {
  margin-bottom: 0;
}

.chart-card {
  height: 340px;
  display: flex;
  flex-direction: column;
  background: rgba(16, 33, 60, 0.6);
  border: 1px solid rgba(0, 212, 255, 0.15);
  border-radius: 8px;
  padding: 12px 16px;
}

.chart-title {
  font-size: 15px;
  font-weight: 600;
  color: #cfe8ff;
  padding-left: 10px;
  border-left: 3px solid #00d4ff;
  margin-bottom: 8px;
}

.chart-body {
  flex: 1;
  min-height: 0;
}

/* 故障排行 */
.rank-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 4px;
}

.rank-body::-webkit-scrollbar {
  width: 4px;
}
.rank-body::-webkit-scrollbar-thumb {
  background: rgba(0, 212, 255, 0.3);
  border-radius: 2px;
}

.rank-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.rank-no {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  color: #fff;
  background: #2c4a6e;
}

.rank-1 {
  background: #ff4d4f;
}
.rank-2 {
  background: #ff7a45;
}
.rank-3 {
  background: #faad14;
}
.rank-normal {
  background: #2c4a6e;
}

.rank-name {
  flex-shrink: 0;
  width: 90px;
  font-size: 13px;
  color: #cfe8ff;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rank-bar {
  flex: 1;
  min-width: 0;
}

.rank-value {
  flex-shrink: 0;
  width: 44px;
  text-align: right;
  font-size: 13px;
  color: #ffd66b;
  font-variant-numeric: tabular-nums;
}

/* 告警滚动 */
.alert-body {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  position: relative;
}

.alert-scroll {
  height: 100%;
  overflow: hidden;
}

.alert-list {
  animation: alert-scroll linear infinite;
}

.alert-scroll:hover .alert-list {
  animation-play-state: paused;
}

@keyframes alert-scroll {
  0% {
    transform: translateY(0);
  }
  100% {
    transform: translateY(-50%);
  }
}

.alert-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 4px;
  border-bottom: 1px dashed rgba(0, 212, 255, 0.1);
}

.alert-title {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  color: #cfe8ff;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.alert-time {
  flex-shrink: 0;
  font-size: 12px;
  color: #6b88a8;
}

/* Element Plus 告警空状态在深色背景下优化 */
.alert-body :deep(.el-empty__description p),
.rank-body :deep(.el-empty__description p) {
  color: #6b88a8;
}
</style>
