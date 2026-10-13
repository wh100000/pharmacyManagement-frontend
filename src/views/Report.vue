<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import { Search, Refresh } from '@element-plus/icons-vue'
import ExportButton from '@/components/ExportButton.vue'
import {
  getMaintainerPerformance,
  getStockSummary,
  type MaintainerPerformance,
  type MaintainerPerformanceQuery,
  type StockSummary
} from '@/api/report'
import { getPharmacyList, type PharmacyOption } from '@/api/pharmacy'
import { showSuccess, showWarning } from '@/utils/message'

// ===== Tab =====
const activeTab = ref('stock')
const pharmacyOptions = ref<PharmacyOption[]>([])
const showPharmacyFilter = computed(() => pharmacyOptions.value.length > 1)

// ===== 时间范围 =====
type TimeRange = 'today' | 'week' | 'month' | 'all' | 'custom'

function getRange(val: TimeRange): [string, string] {
  const now = dayjs()
  const fmt = 'YYYY-MM-DD'
  switch (val) {
    case 'today':
      return [now.format(fmt), now.format(fmt)]
    case 'week':
      return [now.subtract(6, 'day').format(fmt), now.format(fmt)]
    case 'month':
      return [now.subtract(29, 'day').format(fmt), now.format(fmt)]
    default:
      return ['', '']
  }
}

// ===== CSV 字段转义 =====
function csvCell(v: any): string {
  const s = v == null ? '' : String(v)
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}

function nowFileName(): string {
  const d = new Date()
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

function downloadCsv(header: string[], lines: string[], filename: string) {
  const csv = '\uFEFF' + header.map(csvCell).join(',') + '\n' + lines.join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

// ===== 维护人员绩效 =====
const pharmacyId = ref<number | undefined>(undefined)
const dateRange = ref<[string, string] | null>(null)
const list = ref<MaintainerPerformance[]>([])
const loading = ref(false)
const maintainerTimeRange = ref<TimeRange>('month')

async function fetchList() {
  loading.value = true
  try {
    const params: MaintainerPerformanceQuery = {}
    if (pharmacyId.value) params.pharmacyId = pharmacyId.value
    if (dateRange.value && dateRange.value.length === 2) {
      params.startTime = `${dateRange.value[0]} 00:00:00`
      params.endTime = `${dateRange.value[1]} 23:59:59`
    }
    const res = await getMaintainerPerformance(params)
    list.value = res || []
  } catch (e) {
    console.error('查询维护人员绩效统计失败:', e)
  } finally {
    loading.value = false
  }
}

async function fetchPharmacyOptions() {
  try {
    const data = await getPharmacyList()
    pharmacyOptions.value = data || []
  } catch (e) {
    console.error('加载药房列表失败:', e)
  }
}

function handleSearch() {
  fetchList()
}

function handleReset() {
  pharmacyId.value = undefined
  maintainerTimeRange.value = 'month'
  const [s, e] = getRange('month')
  dateRange.value = s && e ? [s, e] : null
  fetchList()
}

function onMaintainerRangeChange(val: string | number | boolean | undefined) {
  const v = val as TimeRange
  if (v === 'custom') return
  const [s, e] = getRange(v)
  dateRange.value = s && e ? [s, e] : null
  fetchList()
}

function onMaintainerCustomChange(val: [string, string] | null) {
  dateRange.value = val
  fetchList()
}

function handleExport() {
  const rows = list.value
  if (!rows.length) {
    showWarning('没有可导出的数据')
    return
  }
  const header = ['姓名', '接单量', '故障数', '已完成数', '完成率(%)', '平均响应时间(分钟)', '评分']
  const lines = rows.map((r) =>
    [r.name, r.orderCount, r.faultCount, r.completedCount, r.completionRate, r.avgResponseTime, r.rating]
      .map(csvCell)
      .join(',')
  )
  downloadCsv(header, lines, `维护人员绩效统计_${nowFileName()}.csv`)
  showSuccess('导出成功')
}

function rateStatus(rate: number): '' | 'success' | 'warning' | 'exception' {
  if (rate >= 90) return 'success'
  if (rate >= 70) return ''
  if (rate >= 50) return 'warning'
  return 'exception'
}

// ===== 出入库汇总 =====
const stockGroupBy = ref<'drug' | 'batch'>('drug')
const stockDateRange = ref<[string, string] | null>(null)
const stockPharmacyId = ref<number | undefined>(undefined)
const stockSummary = ref<StockSummary[]>([])
const stockLoading = ref(false)
const stockTimeRange = ref<TimeRange>('month')

async function fetchStockSummary() {
  stockLoading.value = true
  try {
    const params: any = { groupBy: stockGroupBy.value }
    if (stockDateRange.value && stockDateRange.value.length === 2) {
      params.startTime = `${stockDateRange.value[0]} 00:00:00`
      params.endTime = `${stockDateRange.value[1]} 23:59:59`
    }
    if (stockPharmacyId.value) {
      params.pharmacyId = stockPharmacyId.value
    }
    stockSummary.value = await getStockSummary(params)
  } catch (e) {
    console.error('查询出入库汇总失败:', e)
  } finally {
    stockLoading.value = false
  }
}

function handleResetStock() {
  stockGroupBy.value = 'drug'
  stockPharmacyId.value = undefined
  stockTimeRange.value = 'month'
  const [s, e] = getRange('month')
  stockDateRange.value = s && e ? [s, e] : null
  fetchStockSummary()
}

function onStockRangeChange(val: string | number | boolean | undefined) {
  const v = val as TimeRange
  if (v === 'custom') return
  const [s, e] = getRange(v)
  stockDateRange.value = s && e ? [s, e] : null
  fetchStockSummary()
}

function onStockCustomChange(val: [string, string] | null) {
  stockDateRange.value = val
  fetchStockSummary()
}

function handleExportStock() {
  const rows = stockSummary.value
  if (!rows.length) {
    showWarning('没有可导出的数据')
    return
  }

  const isBatch = stockGroupBy.value === 'batch'

  const header = isBatch
    ? ['药品编码', '药品名称', '批号', '有效期至',
       '入库(颗粒g)', '出库(颗粒g)', '结余(颗粒g)',
       '入库(饮片g)', '出库(饮片g)', '结余(饮片g)']
    : ['药品编码', '药品名称',
       '入库(颗粒g)', '出库(颗粒g)', '结余(颗粒g)',
       '入库(饮片g)', '出库(饮片g)', '结余(饮片g)']

  const lines = rows.map((r) => {
    const eq = Number(r.equivalent || 1)
    const inW = Number(r.inWeight || 0)
    const outW = Number(r.outWeight || 0)
    const balW = Number(r.balanceWeight || 0)

    const inHerb = (inW * eq).toFixed(2)
    const outHerb = (outW * eq).toFixed(2)
    const balHerb = (balW * eq).toFixed(2)

    if (isBatch) {
      return [
        r.drugCode, r.drugName, r.batchNo, r.expiryDate,
        inW.toFixed(2), outW.toFixed(2), balW.toFixed(2),
        inHerb, outHerb, balHerb
      ].map(csvCell).join(',')
    }
    return [
      r.drugCode, r.drugName,
      inW.toFixed(2), outW.toFixed(2), balW.toFixed(2),
      inHerb, outHerb, balHerb
    ].map(csvCell).join(',')
  })

  downloadCsv(header, lines, `出入库汇总_${nowFileName()}.csv`)
  showSuccess('导出成功')
}

function weightClass(weight: number): string {
  if (weight < 0) return 'text-danger'
  if (weight === 0) return 'text-muted'
  return 'text-success'
}

// 切 Tab 自动查询
watch(activeTab, (val) => {
  if (val === 'stock' && stockSummary.value.length === 0) {
    fetchStockSummary()
  }
  if (val === 'maintainer' && list.value.length === 0) {
    fetchList()
  }
})

// ===== 初始化 =====
onMounted(() => {
  const [s, e] = getRange('month')
  dateRange.value = s && e ? [s, e] : null
  stockDateRange.value = s && e ? [s, e] : null

  fetchStockSummary()
  fetchPharmacyOptions()
})
</script>

<template>
  <div class="report-page">
    <el-tabs v-model="activeTab">
      <!-- Tab 2：出入库汇总 -->
      <el-tab-pane label="出入库汇总" name="stock">
        <el-card shadow="never" class="search-card">
          <el-form inline @submit.prevent>
            <el-form-item label="汇总方式">
              <el-radio-group v-model="stockGroupBy" @change="fetchStockSummary">
                <el-radio-button label="drug">按药品</el-radio-button>
                <el-radio-button label="batch">按批号</el-radio-button>
              </el-radio-group>
            </el-form-item>

            <el-form-item v-if="showPharmacyFilter" label="药房">
              <el-select
                v-model="stockPharmacyId"
                placeholder="全部药房"
                clearable
                filterable
                style="width: 200px"
              >
                <el-option
                  v-for="item in pharmacyOptions"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id"
                />
              </el-select>
            </el-form-item>

            <el-form-item label="日期">
              <el-radio-group v-model="stockTimeRange" @change="onStockRangeChange">
                <el-radio-button label="today">今天</el-radio-button>
                <el-radio-button label="week">近 7 天</el-radio-button>
                <el-radio-button label="month">近 30 天</el-radio-button>
                <el-radio-button label="all">全部</el-radio-button>
                <el-radio-button label="custom">自定义</el-radio-button>
              </el-radio-group>

              <el-date-picker
                v-if="stockTimeRange === 'custom'"
                v-model="stockDateRange"
                type="daterange"
                range-separator="~"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
                :clearable="true"
                style="margin-left: 12px; width: 260px"
                @change="onStockCustomChange"
              />
            </el-form-item>

            <el-form-item>
              <el-button type="primary" :icon="Search" @click="fetchStockSummary">查询</el-button>
              <el-button :icon="Refresh" @click="handleResetStock">重置</el-button>
              <ExportButton @click="handleExportStock" />
            </el-form-item>
          </el-form>
        </el-card>

        <el-card shadow="never" class="table-card">
          <template #header>
            <div class="card-header">
              <span>出入库汇总</span>
              <el-tag type="info" size="small">共 {{ stockSummary.length }} 种药品</el-tag>
            </div>
          </template>
          <el-table v-loading="stockLoading" :data="stockSummary" border stripe style="width: 100%">
            <el-table-column type="index" label="序号" width="70" align="center" />
            <el-table-column prop="drugCode" label="药品编码" width="140" />
            <el-table-column prop="drugName" label="药品名称" min-width="180" show-overflow-tooltip />
            <el-table-column prop="manufacturerName" label="厂商" min-width="140" show-overflow-tooltip />
            <el-table-column v-if="stockGroupBy === 'batch'" prop="batchNo" label="批号" width="120" show-overflow-tooltip />
            <el-table-column prop="spec" label="规格" width="120" show-overflow-tooltip />
            <el-table-column prop="equivalent" label="当量" width="80" align="center" />

            <el-table-column label="入库合计" width="180" align="right">
              <template #default="{ row }">
                <div class="cell-line">
                  <span class="num-primary">{{ Number(row.inWeight || 0).toFixed(2) }}</span>
                  <span class="unit">g</span>
                  <span class="sub">颗粒</span>
                </div>
                <div class="cell-line">
                  <span class="num-primary">
                    {{ (Number(row.inWeight || 0) * Number(row.equivalent || 1)).toFixed(2) }}
                  </span>
                  <span class="unit">g</span>
                  <span class="sub">饮片</span>
                </div>
                <div class="cell-line sub">（{{ row.inCount }}{{ row.unit }}）</div>
              </template>
            </el-table-column>

            <el-table-column label="出库合计" width="180" align="right">
              <template #default="{ row }">
                <div class="cell-line">
                  <span class="num-warning">{{ Number(row.outWeight || 0).toFixed(2) }}</span>
                  <span class="unit">g</span>
                  <span class="sub">颗粒</span>
                </div>
                <div class="cell-line">
                  <span class="num-warning">
                    {{ (Number(row.outWeight || 0) * Number(row.equivalent || 1)).toFixed(2) }}
                  </span>
                  <span class="unit">g</span>
                  <span class="sub">饮片</span>
                </div>
                <div class="cell-line sub">（{{ row.outCount }}{{ row.unit }}）</div>
              </template>
            </el-table-column>

            <el-table-column label="结余" width="180" align="right">
              <template #default="{ row }">
                <div class="cell-line">
                  <span :class="weightClass(Number(row.balanceWeight || 0))">
                    {{ Number(row.balanceWeight || 0).toFixed(2) }}
                  </span>
                  <span class="unit">g</span>
                  <span class="sub">颗粒</span>
                </div>
                <div class="cell-line">
                  <span :class="weightClass(Number(row.balanceWeight || 0) * Number(row.equivalent || 1))">
                    {{ (Number(row.balanceWeight || 0) * Number(row.equivalent || 1)).toFixed(2) }}
                  </span>
                  <span class="unit">g</span>
                  <span class="sub">饮片</span>
                </div>
                <div class="cell-line sub">（{{ row.balance }}{{ row.unit }}）</div>
              </template>
            </el-table-column>
          </el-table>

          <el-empty v-if="!stockLoading && !stockSummary.length" description="暂无出入库数据" />
        </el-card>
      </el-tab-pane>

      <!-- Tab 1：维护人员绩效 -->
      <el-tab-pane label="维护人员绩效" name="maintainer">
        <el-card shadow="never" class="search-card">
          <el-form inline @submit.prevent>
            <el-form-item v-if="showPharmacyFilter" label="药房">
              <el-select
                v-model="pharmacyId"
                placeholder="全部药房"
                clearable
                filterable
                style="width: 200px"
              >
                <el-option
                  v-for="item in pharmacyOptions"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id"
                />
              </el-select>
            </el-form-item>

            <el-form-item label="日期">
              <el-radio-group v-model="maintainerTimeRange" @change="onMaintainerRangeChange">
                <el-radio-button label="today">今天</el-radio-button>
                <el-radio-button label="week">近 7 天</el-radio-button>
                <el-radio-button label="month">近 30 天</el-radio-button>
                <el-radio-button label="all">全部</el-radio-button>
                <el-radio-button label="custom">自定义</el-radio-button>
              </el-radio-group>

              <el-date-picker
                v-if="maintainerTimeRange === 'custom'"
                v-model="dateRange"
                type="daterange"
                range-separator="~"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
                :clearable="true"
                style="margin-left: 12px; width: 260px"
                @change="onMaintainerCustomChange"
              />
            </el-form-item>

            <el-form-item>
              <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
              <el-button :icon="Refresh" @click="handleReset">重置</el-button>
              <ExportButton @click="handleExport" />
            </el-form-item>
          </el-form>
        </el-card>

        <el-card shadow="never" class="table-card">
          <template #header>
            <div class="card-header">
              <span>维护人员绩效统计</span>
              <el-tag type="info" size="small">共 {{ list.length }} 人</el-tag>
            </div>
          </template>

          <el-table v-loading="loading" :data="list" border stripe style="width: 100%">
            <el-table-column type="index" label="排名" width="70" align="center" />
            <el-table-column prop="name" label="姓名" min-width="120" show-overflow-tooltip />
            <el-table-column prop="orderCount" label="接单量" width="100" align="center" sortable />
            <el-table-column prop="faultCount" label="故障数" width="100" align="center" sortable />
            <el-table-column prop="completedCount" label="已完成数" width="110" align="center" sortable />
            <el-table-column label="完成率" min-width="180" align="center">
              <template #default="{ row }">
                <el-progress
                  :percentage="Number(row.completionRate)"
                  :status="rateStatus(Number(row.completionRate))"
                  :stroke-width="14"
                  text-inside
                />
              </template>
            </el-table-column>
            <el-table-column label="平均响应时间" width="150" align="center" sortable :sort-by="'avgResponseTime'">
              <template #default="{ row }">
                {{ row.avgResponseTime }} 分钟
              </template>
            </el-table-column>
            <el-table-column label="评分" width="180" align="center">
              <template #default="{ row }">
                <el-rate
                  v-model="row.rating"
                  disabled
                  allow-half
                  :max="5"
                  show-score
                  score-template="{value}"
                />
              </template>
            </el-table-column>
          </el-table>

          <el-empty v-if="!loading && !list.length" description="暂无绩效数据" />
        </el-card>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<style scoped>
.report-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.search-card :deep(.el-form-item) {
  margin-bottom: 0;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.text-in { color: #67c23a; }
.text-out { color: #e6a23c; }

.num-primary { color: #67c23a; font-weight: 600; font-variant-numeric: tabular-nums; }
.num-warning { color: #e6a23c; font-weight: 600; font-variant-numeric: tabular-nums; }

.unit {
  color: #909399;
  font-size: 12px;
  margin-left: 2px;
}

.sub {
  color: #909399;
  font-size: 12px;
  margin-left: 4px;
  font-variant-numeric: tabular-nums;
}

.text-danger { color: #f56c6c; font-weight: 600; }
.text-muted { color: #c0c4cc; }
.text-primary { color: #409eff; }
.text-success { color: #67c23a; font-weight: 600; }

.cell-line {
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
}
</style>