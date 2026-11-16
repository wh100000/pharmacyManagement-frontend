<template>
  <div class="stock-log-page">
    <el-card shadow="never">
      <!-- 筛选 -->
      <el-form :inline="true" :model="query" class="filter-form">
        <el-form-item label="药品">
          <DrugSearchInput
            v-model="query.keyword"
            placeholder="药品名称/编码/拼音"
            width="200px"
            @select="handleSearch"
          />
        </el-form-item>

        <el-form-item label="药房">
          <el-select
            v-model="query.pharmacyId"
            placeholder="全部药房"
            clearable
            filterable
            style="width: 180px"
          >
            <el-option
              v-for="item in pharmacyOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="类型">
          <el-select
            v-model="query.changeType"
            placeholder="全部"
            clearable
            style="width: 140px"
          >
            <el-option
              v-for="item in CHANGE_TYPES"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="状态">
          <el-radio-group v-model="query.status" @change="handleSearch">
            <el-radio-button :value="undefined">全部</el-radio-button>
            <el-radio-button :value="1">成功</el-radio-button>
            <el-radio-button :value="0">失败</el-radio-button>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="时间">
          <el-date-picker
            v-model="timeRange"
            type="datetimerange"
            range-separator="~"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            :clearable="true"
            style="width: 360px"
            @change="handleTimeChange"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 列表 -->
      <el-table
        v-loading="loading"
        :data="list"
        border
        stripe
        style="margin-top: 8px"
      >
        <el-table-column prop="createTime" label="时间" width="160" />
        <el-table-column prop="drugCode" label="药品编码" width="120" show-overflow-tooltip />
        <el-table-column prop="drugName" label="药品名称" min-width="140" show-overflow-tooltip />
        <el-table-column prop="pharmacyName" label="药房" width="140" show-overflow-tooltip />
        <el-table-column prop="batchNo" label="批号" width="120" show-overflow-tooltip />
        <el-table-column prop="expiryDate" label="有效期" width="110" align="center" />

        <el-table-column label="类型" width="120" align="center">
          <template #default="{ row }">
            <el-tag :type="changeTypeTag(row.changeType)" size="small">
              {{ changeTypeText(row.changeType) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="changeQuantity" label="变更量" width="90" align="right">
          <template #default="{ row }">
            {{ row.changeQuantity != null ? row.changeQuantity : '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="beforeQuantity" label="变更前" width="80" align="right">
          <template #default="{ row }">
            {{ row.beforeQuantity != null ? row.beforeQuantity : '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="afterQuantity" label="变更后" width="80" align="right">
          <template #default="{ row }">
            {{ row.afterQuantity != null ? row.afterQuantity : '-' }}
          </template>
        </el-table-column>

        <el-table-column prop="relatedOrderNo" label="单号" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.relatedOrderNo || '-' }}</template>
        </el-table-column>
        <el-table-column prop="operatorName" label="操作人" width="100" show-overflow-tooltip />

        <el-table-column label="状态" width="80" align="center" fixed="right">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small">
              {{ row.status === 1 ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="errorMsg" label="失败原因" min-width="180" show-overflow-tooltip fixed="right">
          <template #default="{ row }">{{ row.errorMsg || '-' }}</template>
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
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { getStockLogPage, type StockLog, type StockLogQuery } from '@/api/stock-log'
import { getPharmacyList, type PharmacyOption } from '@/api/pharmacy'
import { showError } from '@/utils/message'
import { PAGINATION_DEFAULTS } from '@/config/pagination'
import DrugSearchInput from '@/components/DrugSearchInput.vue'

const loading = ref(false)
const list = ref<StockLog[]>([])
const total = ref(0)
const pharmacyOptions = ref<PharmacyOption[]>([])
const timeRange = ref<[string, string] | null>(null)

// ===== 查询条件 =====
const query = reactive<StockLogQuery>({
  pageNum: PAGINATION_DEFAULTS.pageNum,
  pageSize: PAGINATION_DEFAULTS.pageSize,
  keyword: '',
  pharmacyId: undefined,
  changeType: undefined,
  status: undefined,
  startTime: undefined,
  endTime: undefined,
})

// ===== 类型选项 =====
const CHANGE_TYPES = [
  { value: 'purchase_in', label: '采购入库' },
  { value: 'prescription_out', label: '处方出库' },
  { value: 'adjustment', label: '盘点调整' },
  { value: 'manual_adjust_in', label: '手动调增' },
  { value: 'manual_adjust_out', label: '手动调减' },
  { value: 'scrap', label: '报损' },
  { value: 'return', label: '退货' },
]

function changeTypeText(t: string): string {
  return CHANGE_TYPES.find(o => o.value === t)?.label || t
}

function changeTypeTag(t: string): 'success' | 'warning' | 'info' | 'danger' | undefined {
  const map: Record<string, 'success' | 'warning' | 'info' | 'danger'> = {
    purchase_in: 'success',
    prescription_out: 'warning',
    adjustment: 'info',
    manual_adjust_in: 'success',
    manual_adjust_out: 'warning',
    scrap: 'danger',
    return: 'info',
  }
  return map[t] ?? 'info'
}

// ===== 数据加载 =====
async function fetchList() {
  loading.value = true
  try {
    const res = await getStockLogPage(query)
    list.value = res.records || []
    total.value = res.total || 0
  } catch (e: any) {
    showError(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function fetchOptions() {
  try {
    const pharmacies = await getPharmacyList()
    pharmacyOptions.value = pharmacies || []
  } catch (e) {
    console.error('加载药房失败:', e)
  }
}

function handleSearch() {
  query.pageNum = 1
  fetchList()
}

function handleReset() {
  query.pageNum = 1
  query.keyword = ''
  query.pharmacyId = undefined
  query.changeType = undefined
  query.status = undefined
  query.startTime = undefined
  query.endTime = undefined
  timeRange.value = null
  fetchList()
}

function handleTimeChange(val: [string, string] | null) {
  if (val) {
    query.startTime = val[0]
    query.endTime = val[1]
  } else {
    query.startTime = undefined
    query.endTime = undefined
  }
  handleSearch()
}

// ===== 初始化 =====
onMounted(() => {
  fetchOptions()
  fetchList()
})
</script>

<style scoped>
.stock-log-page {
  padding: 16px;
}
.filter-form {
  margin-bottom: 0;
}
.filter-form :deep(.el-form-item) {
  margin-bottom: 12px;
}
</style>