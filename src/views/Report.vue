<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Refresh, Download } from '@element-plus/icons-vue'
import { getMaintainerPerformance, type MaintainerPerformance, type MaintainerPerformanceQuery } from '@/api/report'
import { getPharmacyList, type PharmacyOption } from '@/api/pharmacy'

// ===== 查询条件 =====
const pharmacyId = ref<number | undefined>(undefined)
// 日期范围：[startDate, endDate]，value-format 为 YYYY-MM-DD 字符串
const dateRange = ref<[string, string] | null>(null)

// ===== 表格数据 =====
const list = ref<MaintainerPerformance[]>([])
const loading = ref(false)

// ===== 药房下拉 =====
const pharmacyOptions = ref<PharmacyOption[]>([])

// 加载列表
async function fetchList() {
  loading.value = true
  try {
    const params: MaintainerPerformanceQuery = {}
    if (pharmacyId.value) params.pharmacyId = pharmacyId.value
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }
    const res = await getMaintainerPerformance(params)
    list.value = res || []
  } catch (e) {
    console.error('查询维护人员绩效统计失败:', e)
  } finally {
    loading.value = false
  }
}

// 加载药房下拉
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
  dateRange.value = null
  fetchList()
}

// ===== 导出 CSV =====
function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}
function nowFileName(): string {
  const d = new Date()
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

function handleExport() {
  const rows = list.value
  if (!rows.length) {
    ElMessage.warning('没有可导出的数据')
    return
  }
  const header = ['姓名', '接单量', '故障数', '已完成数', '完成率(%)', '平均响应时间(分钟)', '评分']
  const lines = rows.map((r) =>
    [r.name, r.orderCount, r.faultCount, r.completedCount, r.completionRate, r.avgResponseTime, r.rating].join(',')
  )
  // 加 UTF-8 BOM 防止中文乱码
  const csv = '\uFEFF' + header.join(',') + '\n' + lines.join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `维护人员绩效统计_${nowFileName()}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  ElMessage.success('导出成功')
}

// ===== 显示辅助 =====
// 完成率进度条颜色
function rateStatus(rate: number): '' | 'success' | 'warning' | 'exception' {
  if (rate >= 90) return 'success'
  if (rate >= 70) return ''
  if (rate >= 50) return 'warning'
  return 'exception'
}

onMounted(() => {
  fetchPharmacyOptions()
  fetchList()
})
</script>

<template>
  <div class="report-page">
    <!-- 筛选栏 -->
    <el-card shadow="never" class="search-card">
      <el-form :model="{ pharmacyId, dateRange }" inline @submit.prevent>
        <el-form-item label="药房">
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
        <el-form-item label="日期范围">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            style="width: 260px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
          <el-button :icon="Refresh" @click="handleReset">重置</el-button>
          <el-button type="success" :icon="Download" @click="handleExport">导出</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 统计表格 -->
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
</style>
