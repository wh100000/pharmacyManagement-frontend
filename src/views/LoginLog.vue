<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import dayjs from 'dayjs'
import request from '@/utils/request'
import { showError } from '@/utils/message'
import { Search, Refresh } from '@element-plus/icons-vue'
import { PAGINATION_DEFAULTS } from '@/config/pagination'
interface LoginLogItem {
  id: number
  userId?: number
  username: string
  ip: string
  userAgent: string
  status: number
  message?: string
  loginTime: string
}

const loading = ref(false)
const list = ref<LoginLogItem[]>([])
const total = ref(0)

const query = reactive({
  pageNum: PAGINATION_DEFAULTS.pageNum,
  pageSize: PAGINATION_DEFAULTS.pageSize,
  username: '',
  status: undefined as number | undefined,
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

// ===== 数据加载 =====
async function fetchList() {
  loading.value = true
  try {
    const res: any = await request.get('/login-log/page', {
      params: {
        pageNum: query.pageNum,
        pageSize: query.pageSize,
        username: query.username || undefined,
        status: query.status,
        startTime: query.startTime || undefined,
        endTime: query.endTime || undefined,
      },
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
  query.status = undefined
  timeRange.value = 'week'
  customRange.value = null
  const [s, e] = getRange('week')
  query.startTime = s
  query.endTime = e
  fetchList()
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
  <div class="login-log-page">
    <el-card shadow="never">
      <!-- 筛选 -->
      <el-form :inline="true" :model="query" class="filter-form">
        <el-form-item label="用户名">
          <el-input
            v-model="query.username"
            placeholder="用户名"
            clearable
            style="width: 150px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>

        <el-form-item label="结果">
          <el-select v-model="query.status" placeholder="全部" clearable style="width: 100px">
            <el-option label="成功" :value="1" />
            <el-option label="失败" :value="0" />
          </el-select>
        </el-form-item>

        <!-- 时间范围 -->
        <el-form-item label="时间">
          <el-radio-group v-model="timeRange" @change="onRangeChange">
            <el-radio-button value="today">今天</el-radio-button>
            <el-radio-button value="week">近 7 天</el-radio-button>
            <el-radio-button value="month">近 30 天</el-radio-button>
            <el-radio-button value="all">全部</el-radio-button>
            <el-radio-button value="custom">自定义</el-radio-button>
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
          <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
          <el-button :icon="Refresh" @click="reset">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 列表 -->
      <el-table v-loading="loading" :data="list" border style="margin-top: 8px">
        <el-table-column prop="loginTime" label="时间" width="200" />
        <el-table-column prop="username" label="用户名" width="140" />
        <el-table-column prop="ip" label="IP" width="140" />
        <el-table-column prop="userAgent" label="设备" min-width="200" show-overflow-tooltip />
        <el-table-column label="结果" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small">
              {{ row.status === 1 ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="message" label="说明" min-width="120" show-overflow-tooltip />
      </el-table>

      <el-empty v-if="!loading && list.length === 0" description="暂无登录日志" />

      <!-- 分页 -->
<MyPagination
  v-model:page-num="query.pageNum"
  v-model:page-size="query.pageSize"
  :total="total"
  @change="fetchList"
/>
    </el-card>
  </div>
</template>

<style scoped>
.login-log-page {
  padding: 16px;
}
.filter-form {
  margin-bottom: 0;
}
.filter-form :deep(.el-form-item) {
  margin-bottom: 12px;
}
</style>