<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  Refresh,
  WarningFilled,
  Box,
  ShoppingCart,
  FirstAidKit
  // 设备/处方交付时恢复以下图标
  // Cpu,
  // Setting,
  // Document
} from '@element-plus/icons-vue'
import {
  getPharmacyWorkbench,
  type PharmacyWorkbenchData,
  type StockAlertItem
  // 设备/处方交付时恢复以下类型
  // type DeviceStatusCount,
  // type PrescriptionOverview
} from '@/api/dashboard'
import { getPharmacyList, type PharmacyOption } from '@/api/pharmacy'
import type { TableRow } from '@/types/table'

const router = useRouter()

// ===== 数据 =====
const data = ref<PharmacyWorkbenchData | null>(null)
const loading = ref(false)

// ===== 药房下拉（新模型） =====
const pharmacyOptions = ref<PharmacyOption[]>([])
const selectedPharmacyId = ref<number | undefined>(undefined)

// 当前展示的药房名（单药房直接显示，多药房跟随下拉）
const currentPharmacyName = computed(() => {
  if (selectedPharmacyId.value == null) return ''
  const hit = pharmacyOptions.value.find(p => p.id === selectedPharmacyId.value)
  return hit?.name ?? ''
})

// ===== 自动刷新 =====
const AUTO_REFRESH_SECONDS = 30
const autoRefresh = ref(true)
const countdown = ref(AUTO_REFRESH_SECONDS)
let timer: number | undefined

// ===== 库存预警列表 =====
const stockAlerts = computed<StockAlertItem[]>(() => data.value?.lowStockDrugs ?? [])

// ===== 快捷操作 =====
const quickActions = [
  {
    title: '药品入库',
    desc: '录入或更新药品库存',
    icon: ShoppingCart,
    color: '#67c23a',
    route: '/stock'
  },
  {
    title: '药品管理',
    desc: '查看药品档案',
    icon: FirstAidKit,
    color: '#409eff',
    route: '/drug'
  },
  {
    title: '库存管理',
    desc: '查看库存列表',
    icon: Box,
    color: '#e6a23c',
    route: '/stock'
  }
]

// ===== 库存进度 =====
function stockPercent(item: TableRow<StockAlertItem>): number {
  if (!item.threshold || item.threshold <= 0) return 100
  return Math.min(Math.round((item.currentStock / item.threshold) * 100), 100)
}

function isLowStock(item: TableRow<StockAlertItem>): boolean {
  return item.currentStock <= item.threshold
}

// ===== 加载药房下拉 =====
async function loadPharmacyOptions() {
  try {
    const list = await getPharmacyList()
    pharmacyOptions.value = list || []
    if (pharmacyOptions.value.length > 0) {
      selectedPharmacyId.value = pharmacyOptions.value[0].id
    }
  } catch (e) {
    console.error('加载药房列表失败:', e)
    pharmacyOptions.value = []
  }
}

// ===== 拉取数据 =====
async function fetchData() {
  if (!selectedPharmacyId.value) {
    ElMessage.warning('请选择药房')
    return
  }
  loading.value = true
  try {
    data.value = await getPharmacyWorkbench(selectedPharmacyId.value)
  } catch (e) {
    console.error('加载药房工作台数据失败:', e)
  } finally {
    loading.value = false
  }
}

function handleRefresh() {
  fetchData()
  countdown.value = AUTO_REFRESH_SECONDS
}

function goRoute(route: string) {
  router.push(route)
}

// ===== 自动刷新 =====
function startTimer() {
  timer = window.setInterval(() => {
    if (!autoRefresh.value) return
    countdown.value -= 1
if (countdown.value <= 0) {
  if (selectedPharmacyId.value) {
    fetchData()
  }
  countdown.value = AUTO_REFRESH_SECONDS
}
  }, 1000)
}

onMounted(async () => {
  await loadPharmacyOptions()
  if (selectedPharmacyId.value) {
    fetchData()
  }
  startTimer()
})

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})
</script>
<template>
  <div v-loading="loading" class="workbench">
    <!-- 头部 -->
    <div class="workbench-header">
<div class="header-info">
  <h2 class="title">药房工作台</h2>

  <!-- 多药房：下拉选 -->
  <el-select
    v-if="pharmacyOptions.length > 1"
    v-model="selectedPharmacyId"
    placeholder="选择药房"
    size="small"
    style="width: 180px"
    @change="fetchData"
  >
    <el-option
      v-for="p in pharmacyOptions"
      :key="p.id"
      :label="p.name"
      :value="p.id"
    />
  </el-select>

  <!-- 单药房：直接显示名称 -->
  <span v-else-if="pharmacyOptions.length === 1" class="subtitle">
    {{ currentPharmacyName }}
  </span>

  <!-- 无可访问药房 -->
  <span v-else class="subtitle warning">无可访问药房</span>
</div>
      <div class="header-actions">
        <span class="auto-tip">
          <el-switch v-model="autoRefresh" size="small" />
          <span class="auto-text">
            自动刷新 {{ autoRefresh ? `${countdown}s` : '已关闭' }}
          </span>
        </span>
        <el-button :icon="Refresh" size="small" @click="handleRefresh">刷新</el-button>
      </div>
    </div>

    <!-- ============================================== -->
    <!-- 设备状态卡片（设备交付时取消注释）                -->
    <!-- ============================================== -->
    <!--
    <el-card shadow="never" class="section-card">
      <template #header>
        <div class="section-title">
          <el-icon><Cpu /></el-icon>
          <span>设备状态</span>
        </div>
      </template>
      <el-row :gutter="16">
        <el-col v-for="card in deviceCards" :key="card.label" :xs="12" :sm="6">
          <div class="status-card" :style="{ background: card.bg }">
            <el-icon class="status-icon" :color="card.color" :size="36">
              <component :is="card.icon" />
            </el-icon>
            <div class="status-info">
              <div class="status-value" :style="{ color: card.color }">{{ card.value }}</div>
              <div class="status-label">{{ card.label }}</div>
            </div>
          </div>
        </el-col>
      </el-row>
    </el-card>
    -->

    <!-- ============================================== -->
    <!-- 今日处方概览（处方交付时取消注释）                -->
    <!-- ============================================== -->
    <!--
    <el-card shadow="never" class="section-card">
      <template #header>
        <div class="section-title">
          <el-icon><Document /></el-icon>
          <span>今日处方概览</span>
        </div>
      </template>
      <el-row :gutter="16">
        <el-col :span="8">
          <div class="rx-block rx-pending">
            <div class="rx-value">{{ rxOverview.pending }}</div>
            <div class="rx-label">待处理</div>
          </div>
        </el-col>
        <el-col :span="8">
          <div class="rx-block rx-processing">
            <div class="rx-value">{{ rxOverview.inProgress }}</div>
            <div class="rx-label">进行中</div>
          </div>
        </el-col>
        <el-col :span="8">
          <div class="rx-block rx-completed">
            <div class="rx-value">{{ rxOverview.completed }}</div>
            <div class="rx-label">已完成</div>
          </div>
        </el-col>
      </el-row>
    </el-card>
    -->

    <!-- 快捷操作 -->
    <el-card shadow="never" class="section-card">
      <template #header>
        <div class="section-title">
          <el-icon><Box /></el-icon>
          <span>快捷操作</span>
        </div>
      </template>
      <el-row :gutter="16">
        <el-col v-for="act in quickActions" :key="act.title" :xs="24" :sm="8">
          <div class="action-card" @click="goRoute(act.route)">
            <el-icon class="action-icon" :color="act.color" :size="32">
              <component :is="act.icon" />
            </el-icon>
            <div class="action-info">
              <div class="action-title">{{ act.title }}</div>
              <div class="action-desc">{{ act.desc }}</div>
            </div>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <!-- 库存预警列表 -->
    <el-card shadow="never" class="section-card">
      <template #header>
        <div class="section-title">
          <el-icon><WarningFilled /></el-icon>
          <span>库存预警</span>
          <el-tag v-if="stockAlerts.length" type="danger" size="small" class="alert-count">
            {{ stockAlerts.length }}
          </el-tag>
        </div>
      </template>
      <el-table :data="stockAlerts" border stripe style="width: 100%">
        <el-table-column type="index" label="序号" width="70" align="center" />
        <el-table-column prop="drugName" label="药品名称" min-width="180" show-overflow-tooltip />
        <el-table-column label="当前库存" width="160" align="center">
          <template #default="{ row }">
            <span :class="{ 'low-stock': isLowStock(row) }">
              {{ row.currentStock }}{{ row.unit || '' }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="预警线" width="120" align="center">
          <template #default="{ row }">
            {{ row.threshold }}{{ row.unit || '' }}
          </template>
        </el-table-column>
        <el-table-column label="库存占比" min-width="200">
          <template #default="{ row }">
            <el-progress
              :percentage="stockPercent(row)"
              :color="isLowStock(row) ? '#f56c6c' : '#67c23a'"
              :stroke-width="14"
              :text-inside="true"
            />
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="isLowStock(row) ? 'danger' : 'success'" effect="dark">
              {{ isLowStock(row) ? '低库存' : '正常' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="!loading && !stockAlerts.length" description="暂无库存预警" />
    </el-card>
  </div>
</template>

<style scoped>
.workbench {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 头部 */
.workbench-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
}

.header-info {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #303133;
}

.subtitle {
  font-size: 13px;
  color: #909399;
}

.subtitle.warning {
  color: #e6a23c;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.auto-tip {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #606266;
}

.auto-text {
  font-variant-numeric: tabular-nums;
}

/* 区块卡片 */
.section-card {
  border-radius: 8px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.alert-count {
  margin-left: 4px;
}

/* 快捷操作 */
.action-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.action-card:hover {
  border-color: #409eff;
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.15);
  transform: translateY(-2px);
}

.action-icon {
  flex-shrink: 0;
}

.action-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.action-desc {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

/* 库存预警 */
.low-stock {
  color: #f56c6c;
  font-weight: 600;
}

/* ============================================== */
/* 设备状态卡片样式（设备交付时恢复）                 */
/* ============================================== */
/*
.status-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  border-radius: 8px;
  transition: transform 0.2s;
}

.status-card:hover {
  transform: translateY(-2px);
}

.status-icon {
  flex-shrink: 0;
}

.status-value {
  font-size: 30px;
  font-weight: 700;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.status-label {
  font-size: 14px;
  color: #606266;
  margin-top: 4px;
}
*/

/* ============================================== */
/* 今日处方概览样式（处方交付时恢复）                 */
/* ============================================== */
/*
.rx-block {
  text-align: center;
  padding: 24px 0;
  border-radius: 8px;
}

.rx-pending { background: #ecf5ff; }
.rx-processing { background: #fdf6ec; }
.rx-completed { background: #f0f9eb; }

.rx-value {
  font-size: 32px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.rx-pending .rx-value { color: #409eff; }
.rx-processing .rx-value { color: #e6a23c; }
.rx-completed .rx-value { color: #67c23a; }

.rx-label {
  font-size: 14px;
  color: #606266;
  margin-top: 6px;
}
*/
</style>