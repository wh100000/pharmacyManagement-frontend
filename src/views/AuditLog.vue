<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import dayjs from 'dayjs'
import type { TableRow } from '@/types/table'
import { getAuditLogPage, type AuditLogItem } from '@/api/audit-log'
import { showError } from '@/utils/message'
import { PAGINATION_DEFAULTS } from '@/config/pagination'

const loading = ref(false)
const list = ref<AuditLogItem[]>([])
const total = ref(0)
const detailVisible = ref(false)
const currentDetail = ref<AuditLogItem | null>(null)

// ===== 查询条件 =====
const query = reactive({
  pageNum: PAGINATION_DEFAULTS.pageNum,
  pageSize: PAGINATION_DEFAULTS.pageSize,
  username: '',
  module: '',
  actionType: '',
  startTime: '',
  endTime: '',
})

// ===== 时间范围 =====
type TimeRange = 'today' | 'week' | 'month' | 'all' | 'custom'
const timeRange = ref<TimeRange>('week')
const customRange = ref<[string, string] | null>(null)

function getRange(val: TimeRange): [string, string] {
  const now = dayjs()
  const fmt = 'YYYY-MM-DD HH:mm:ss'
  switch (val) {
    case 'today':
      return [now.startOf('day').format(fmt), now.endOf('day').format(fmt)]
    case 'week':
      return [
        now.subtract(6, 'day').startOf('day').format(fmt),
        now.endOf('day').format(fmt),
      ]
    case 'month':
      return [
        now.subtract(29, 'day').startOf('day').format(fmt),
        now.endOf('day').format(fmt),
      ]
    case 'all':
      return ['', '']
    default:
      return ['', '']
  }
}

function onRangeChange(val: string | number | boolean | undefined) {
  const v = val as TimeRange  
  if (v === 'custom') return
  const [s, e] = getRange(v)
  query.startTime = s
  query.endTime = e
  handleSearch()
}

function onCustomRangeChange(val: [string, string] | null) {
  if (!val) {
    query.startTime = ''
    query.endTime = ''
    handleSearch()
    return
  }
  query.startTime = `${val[0]} 00:00:00`
  query.endTime = `${val[1]} 23:59:59`
  handleSearch()
}

// ===== 字典 =====
const MODULE_OPTIONS = [
  { value: 'USER', label: '用户管理' },
  { value: 'ROLE', label: '角色权限' },
  { value: 'PHARMACY', label: '药房管理' },
  { value: 'DRUG', label: '药品字典' },
  { value: 'STOCK', label: '库存管理' },
  { value: 'DEVICE', label: '设备管理' },
  { value: 'PRESCRIPTION', label: '处方管理' },
  { value: 'REPORT', label: '报表中心' },
  { value: 'MANUFACTURER', label: '厂商字典' },
  { value: 'API_KEY', label: 'API Key' },
  { value: 'AUDIT_LOG', label: '操作日志' },
  { value: 'LOGIN_LOG', label: '登录日志' },
  { value: 'SYSTEM', label: '系统' },
]

const ACTION_OPTIONS = [
  { value: 'LOGIN', label: '登录' },
  { value: 'LOGOUT', label: '登出' },
  { value: 'CREATE', label: '新增' },
  { value: 'UPDATE', label: '编辑' },
  { value: 'DELETE', label: '删除' },
  { value: 'IMPORT', label: '导入' },
  { value: 'EXPORT', label: '导出' },
  { value: 'ENABLE', label: '启用' },
  { value: 'DISABLE', label: '禁用' },
  { value: 'ASSIGN', label: '分配' },
  { value: 'COMMAND', label: '指令' },
  { value: 'OTHER', label: '其他' },
]

function moduleLabel(v?: string) {
  if (!v) return '-'
  return MODULE_OPTIONS.find(o => o.value === v)?.label || v
}

function actionLabel(v?: string) {
  if (!v) return '-'
  return ACTION_OPTIONS.find(o => o.value === v)?.label || v
}

function actionTagType(v: string): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  switch (v) {
    case 'CREATE': return 'success'
    case 'UPDATE': return 'primary'
    case 'DELETE': return 'danger'
    case 'IMPORT':
    case 'EXPORT': return 'warning'
    case 'LOGIN':
    case 'LOGOUT': return 'info'
    default: return 'info'
  }
}

// ===== 数据加载 =====
async function fetchList() {
  loading.value = true
  try {
    const res = await getAuditLogPage({
      pageNum: query.pageNum,
      pageSize: query.pageSize,
      username: query.username || undefined,
      module: query.module || undefined,
      actionType: query.actionType || undefined,
      startTime: query.startTime || undefined,
      endTime: query.endTime || undefined,
    })
    list.value = res.records || []
    total.value = res.total || 0
  } catch (e: any) {
    showError(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  query.pageNum = 1
  fetchList()
}

function reset() {
  query.pageNum = 1
  query.username = ''
  query.module = ''
  query.actionType = ''
  timeRange.value = 'week'
  customRange.value = null
  const [s, e] = getRange('week')
  query.startTime = s
  query.endTime = e
  fetchList()
}

function showDetail(row: TableRow<AuditLogItem>) {
  currentDetail.value = row
  detailVisible.value = true
}

function formatParams(json?: string) {
  if (!json) return '-'
  try {
    return JSON.stringify(JSON.parse(json), null, 2)
  } catch {
    return json
  }
}

// ===== 初始化 =====
onMounted(() => {
  const [s, e] = getRange('week')
  query.startTime = s
  query.endTime = e
  fetchList()
})
</script>

<template>
  <div class="audit-log-page">
    <el-card shadow="never">
      <!-- 筛选 -->
      <el-form :inline="true" :model="query" class="filter-form">
        <el-form-item label="操作人">
          <el-input
            v-model="query.username"
            placeholder="用户名 / 姓名"
            clearable
            style="width: 150px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>

        <el-form-item label="模块">
          <el-select v-model="query.module" placeholder="全部" clearable style="width: 140px">
            <el-option
              v-for="o in MODULE_OPTIONS"
              :key="o.value"
              :label="o.label"
              :value="o.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="操作">
          <el-select v-model="query.actionType" placeholder="全部" clearable style="width: 120px">
            <el-option
              v-for="o in ACTION_OPTIONS"
              :key="o.value"
              :label="o.label"
              :value="o.value"
            />
          </el-select>
        </el-form-item>

        <!-- 时间范围 -->
        <el-form-item label="时间">
          <el-radio-group v-model="timeRange" @change="onRangeChange">
            <el-radio-button label="today">今天</el-radio-button>
            <el-radio-button label="week">近 7 天</el-radio-button>
            <el-radio-button label="month">近 30 天</el-radio-button>
            <el-radio-button label="all">全部</el-radio-button>
            <el-radio-button label="custom">自定义</el-radio-button>
          </el-radio-group>

          <el-date-picker
            v-if="timeRange === 'custom'"
            v-model="customRange"
            type="daterange"
            range-separator="~"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            :clearable="true"
            style="margin-left: 12px; width: 260px"
            @change="onCustomRangeChange"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="reset">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 列表 -->
      <el-table v-loading="loading" :data="list" border style="margin-top: 8px">
        <el-table-column prop="createTime" label="时间" width="200" />
        <el-table-column label="操作人" width="240">
          <template #default="{ row }">
            {{ row.realName || row.username || '-' }}
            <span
              v-if="row.realName && row.username"
              class="text-muted"
            >
              （{{ row.username }}）
            </span>
          </template>
        </el-table-column>
        <el-table-column label="模块" width="110">
          <template #default="{ row }">{{ moduleLabel(row.module) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="actionTagType(row.actionType)" size="small">
              {{ actionLabel(row.actionType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="operationDesc"
          label="描述"
          min-width="160"
          show-overflow-tooltip
        />
        <el-table-column prop="requestIp" label="IP" width="140" />
        <el-table-column label="结果" width="80" align="center">
          <template #default="{ row }">
            <el-tag
              :type="row.result === 'SUCCESS' ? 'success' : 'danger'"
              size="small"
            >
              {{ row.result === 'SUCCESS' ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="durationMs" label="耗时" width="80" align="right">
          <template #default="{ row }">
            {{ row.durationMs != null ? row.durationMs + 'ms' : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="70" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="showDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-empty v-if="!loading && list.length === 0" description="暂无数据" />

      <!-- 分页 -->
<MyPagination
  v-if="total > 0"
  v-model:page-num="query.pageNum"
  v-model:page-size="query.pageSize"
  :total="total"
  @change="fetchList"
/>
    </el-card>

    <!-- 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="操作详情" width="720px">
      <el-descriptions v-if="currentDetail" :column="2" border>
        <el-descriptions-item label="时间">
          {{ currentDetail.createTime }}
        </el-descriptions-item>
        <el-descriptions-item label="操作人">
          {{ currentDetail.realName || '-' }}
          <span v-if="currentDetail.username" style="color: #909399">
            （{{ currentDetail.username }}）
          </span>
        </el-descriptions-item>

        <el-descriptions-item label="模块">
          {{ moduleLabel(currentDetail.module) }}
        </el-descriptions-item>
        <el-descriptions-item label="操作">
          {{ actionLabel(currentDetail.actionType) }}
        </el-descriptions-item>

        <el-descriptions-item label="目标类型">
          {{ currentDetail.targetType || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="目标名称">
          {{ currentDetail.targetName || '-' }}
        </el-descriptions-item>

        <el-descriptions-item label="请求方式">
          {{ currentDetail.requestMethod || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="IP">
          {{ currentDetail.requestIp || '-' }}
        </el-descriptions-item>

        <el-descriptions-item label="请求URL" :span="2">
          <span style="word-break: break-all">
            {{ currentDetail.requestUrl || '-' }}
          </span>
        </el-descriptions-item>

        <el-descriptions-item label="描述" :span="2">
          {{ currentDetail.operationDesc || '-' }}
        </el-descriptions-item>

        <el-descriptions-item label="耗时">
          {{ currentDetail.durationMs != null ? currentDetail.durationMs + ' ms' : '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="结果">
          <el-tag
            :type="currentDetail.result === 'SUCCESS' ? 'success' : 'danger'"
            size="small"
          >
            {{ currentDetail.result === 'SUCCESS' ? '成功' : '失败' }}
          </el-tag>
        </el-descriptions-item>

        <el-descriptions-item
          v-if="currentDetail.errorMsg"
          label="错误"
          :span="2"
        >
          <span style="color: #f56c6c">{{ currentDetail.errorMsg }}</span>
        </el-descriptions-item>

        <el-descriptions-item label="参数" :span="2">
          <pre class="params">{{ formatParams(currentDetail.requestParams) }}</pre>
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<style scoped>
.audit-log-page {
  padding: 16px;
}
.filter-form {
  margin-bottom: 0;
}
.filter-form :deep(.el-form-item) {
  margin-bottom: 12px;
}
.text-muted {
  color: #909399;
  font-size: 12px;
}
.params {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 320px;
  overflow-y: auto;
  background: #f5f7fa;
  padding: 8px 12px;
  border-radius: 4px;
  font-size: 12px;
  color: #303133;
}
</style>