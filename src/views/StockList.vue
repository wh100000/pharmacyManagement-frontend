<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { Search, Refresh } from '@element-plus/icons-vue'
import {
  getStockPage,
  getStockLog,
  stockIn,
  stockOut,
  stockAdjust,
  type Stock,
  type StockQuery,
  type StockLog,
  type StockLogQuery
} from '@/api/stock'
import { getDrugList, type DrugOption } from '@/api/drug'
import { getPharmacyList, type PharmacyOption } from '@/api/pharmacy'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

// ===== 查询条件 =====
const query = reactive<StockQuery>({
  pageNum: 1,
  pageSize: 10,
  drugName: '',
  pharmacyId: undefined,
  lowStock: false
})

// ===== 表格数据 =====
const list = ref<Stock[]>([])
const total = ref(0)
const loading = ref(false)

// ===== 下拉选项 =====
const drugOptions = ref<DrugOption[]>([])
const pharmacyOptions = ref<PharmacyOption[]>([])

// 药房筛选仅超级管理员/区域经理可见
const showPharmacyFilter = computed(() => {
  const roles = userStore.roles
  if (!roles.length) return true // 兜底：无角色信息时可见
  return roles.includes('admin') || roles.includes('region_manager')
})

// 加载列表
async function fetchList() {
  loading.value = true
  try {
    const res = await getStockPage(query)
    list.value = res.records || []
    total.value = res.total || 0
  } catch (e) {
    console.error('查询库存列表失败:', e)
  } finally {
    loading.value = false
  }
}

// 加载下拉选项
async function fetchOptions() {
  try {
    const [drugs, pharmacies] = await Promise.allSettled([getDrugList(), getPharmacyList()])
    if (drugs.status === 'fulfilled') drugOptions.value = drugs.value || []
    if (pharmacies.status === 'fulfilled') pharmacyOptions.value = pharmacies.value || []
  } catch (e) {
    console.error('加载下拉选项失败:', e)
  }
}

function handleSearch() {
  query.pageNum = 1
  fetchList()
}

function handleReset() {
  query.drugName = ''
  query.pharmacyId = undefined
  query.lowStock = false
  query.pageNum = 1
  fetchList()
}

function handleSizeChange(size: number) {
  query.pageSize = size
  query.pageNum = 1
  fetchList()
}

function handleCurrentChange(page: number) {
  query.pageNum = page
  fetchList()
}

// ===== 库存预警判断 =====
function isLowStock(row: Stock): boolean {
  return row.quantity <= row.alertLine
}

// ===== 库存操作弹窗（入库/出库/调整复用） =====
type OpMode = 'in' | 'out' | 'adjust'
const opDialogVisible = ref(false)
const opMode = ref<OpMode>('in')
const opFormRef = ref<FormInstance>()
const opSubmitting = ref(false)
const opForm = reactive({
  drugId: undefined as number | undefined,
  pharmacyId: undefined as number | undefined,
  quantity: undefined as number | undefined,
  orderNo: '',
  newQuantity: undefined as number | undefined
})

const opDialogTitle = computed(() => {
  const map: Record<OpMode, string> = { in: '采购入库', out: '处方出库', adjust: '库存调整' }
  return map[opMode.value]
})
// 单号 label
const orderNoLabel = computed(() => (opMode.value === 'in' ? '采购单号' : '处方号'))

const opFormRules = computed<FormRules>(() => {
  const rules: FormRules = {
    drugId: [{ required: true, message: '请选择药品', trigger: 'change' }],
    pharmacyId: [{ required: true, message: '请选择药房', trigger: 'change' }]
  }
  if (opMode.value === 'adjust') {
    rules.newQuantity = [{ required: true, message: '请输入新库存数量', trigger: 'blur' }]
  } else {
    rules.quantity = [{ required: true, message: '请输入数量', trigger: 'blur' }]
    rules.orderNo = [{ required: true, message: '请输入单号', trigger: 'blur' }]
  }
  return rules
})

function resetOpForm() {
  opForm.drugId = undefined
  opForm.pharmacyId = undefined
  opForm.quantity = undefined
  opForm.orderNo = ''
  opForm.newQuantity = undefined
  opFormRef.value?.clearValidate()
}

function handleOperation(row: Stock, mode: OpMode) {
  resetOpForm()
  opMode.value = mode
  // 预填当前行的药品与药房
  opForm.drugId = row.drugId
  opForm.pharmacyId = row.pharmacyId
  opDialogVisible.value = true
}

async function submitOperation() {
  if (!opFormRef.value) return
  await opFormRef.value.validate(async (valid) => {
    if (!valid) return
    opSubmitting.value = true
    try {
      if (opMode.value === 'in') {
        await stockIn({
          drugId: opForm.drugId as number,
          pharmacyId: opForm.pharmacyId as number,
          quantity: opForm.quantity as number,
          purchaseOrderNo: opForm.orderNo
        })
      } else if (opMode.value === 'out') {
        await stockOut({
          drugId: opForm.drugId as number,
          pharmacyId: opForm.pharmacyId as number,
          quantity: opForm.quantity as number,
          prescriptionNo: opForm.orderNo
        })
      } else {
        await stockAdjust({
          drugId: opForm.drugId as number,
          pharmacyId: opForm.pharmacyId as number,
          newQuantity: opForm.newQuantity as number
        })
      }
      ElMessage.success(`${opDialogTitle.value}成功`)
      opDialogVisible.value = false
      fetchList()
    } catch (e) {
      console.error(`${opDialogTitle.value}失败:`, e)
    } finally {
      opSubmitting.value = false
    }
  })
}

// ===== 库存日志弹窗 =====
const logDialogVisible = ref(false)
const logList = ref<StockLog[]>([])
const logTotal = ref(0)
const logLoading = ref(false)
const logQuery = reactive<StockLogQuery>({
  drugId: 0,
  pharmacyId: 0,
  pageNum: 1,
  pageSize: 10
})
const logTitle = ref('')

async function fetchLogs() {
  logLoading.value = true
  try {
    const res = await getStockLog(logQuery)
    logList.value = res.records || []
    logTotal.value = res.total || 0
  } catch (e) {
    console.error('查询库存日志失败:', e)
  } finally {
    logLoading.value = false
  }
}

function handleViewLog(row: Stock) {
  logQuery.drugId = row.drugId
  logQuery.pharmacyId = row.pharmacyId
  logQuery.pageNum = 1
  logTitle.value = `${row.drugName} - 库存变更记录`
  logDialogVisible.value = true
  fetchLogs()
}

function handleLogSizeChange(size: number) {
  logQuery.pageSize = size
  logQuery.pageNum = 1
  fetchLogs()
}
function handleLogCurrentChange(page: number) {
  logQuery.pageNum = page
  fetchLogs()
}

// 日志变更类型显示
function changeTypeText(t: string): string {
  const map: Record<string, string> = {
    PURCHASE_IN: '采购入库',
    PRESCRIPTION_OUT: '处方出库',
    ADJUST: '盘点调整'
  }
  return map[t] || t
}
function changeTypeTag(t: string): '' | 'success' | 'warning' | 'info' {
  const map: Record<string, '' | 'success' | 'warning' | 'info'> = {
    PURCHASE_IN: 'success',
    PRESCRIPTION_OUT: 'warning',
    ADJUST: 'info'
  }
  return map[t] ?? 'info'
}

onMounted(() => {
  fetchOptions()
  fetchList()
})
</script>

<template>
  <div class="stock-page">
    <!-- 搜索栏 -->
    <el-card shadow="never" class="search-card">
      <el-form :model="query" inline @submit.prevent>
        <el-form-item label="药品名称">
          <el-input
            v-model="query.drugName"
            placeholder="请输入药品名称"
            clearable
            style="width: 200px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item v-if="showPharmacyFilter" label="药房">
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
        <el-form-item>
          <el-checkbox v-model="query.lowStock">仅看低库存</el-checkbox>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">搜索</el-button>
          <el-button :icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 表格 -->
    <el-card shadow="never" class="table-card">
      <el-table v-loading="loading" :data="list" border stripe style="width: 100%">
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="drugCode" label="药品编码" min-width="140" show-overflow-tooltip />
        <el-table-column prop="drugName" label="药品名称" min-width="160" show-overflow-tooltip />
        <el-table-column prop="spec" label="规格" min-width="130" show-overflow-tooltip />
        <el-table-column prop="unit" label="单位" width="80" align="center" />
        <el-table-column label="当前库存" width="120" align="right">
          <template #default="{ row }">
            <span :class="{ 'low-stock': isLowStock(row) }">
              {{ row.quantity }}{{ row.unit }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="pharmacyName" label="所属药房" min-width="150" show-overflow-tooltip />
        <el-table-column prop="updateTime" label="最后更新时间" width="170" />
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button link type="success" size="small" @click="handleOperation(row, 'in')">
              入库
            </el-button>
            <el-button link type="warning" size="small" @click="handleOperation(row, 'out')">
              出库
            </el-button>
            <el-button link type="primary" size="small" @click="handleOperation(row, 'adjust')">
              调整
            </el-button>
            <el-button link type="info" size="small" @click="handleViewLog(row)">
              查看日志
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination">
        <el-pagination
          v-model:current-page="query.pageNum"
          v-model:page-size="query.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 库存操作弹窗（入库/出库/调整） -->
    <el-dialog
      v-model="opDialogVisible"
      :title="opDialogTitle"
      width="480px"
      @closed="resetOpForm"
    >
      <el-form
        ref="opFormRef"
        :model="opForm"
        :rules="opFormRules"
        label-width="90px"
      >
        <el-form-item label="药品" prop="drugId">
          <el-select
            v-model="opForm.drugId"
            placeholder="请选择药品"
            filterable
            style="width: 100%"
          >
            <el-option
              v-for="item in drugOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="药房" prop="pharmacyId">
          <el-select
            v-model="opForm.pharmacyId"
            placeholder="请选择药房"
            filterable
            style="width: 100%"
          >
            <el-option
              v-for="item in pharmacyOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>

        <!-- 入库/出库：数量 + 单号 -->
        <template v-if="opMode !== 'adjust'">
          <el-form-item label="数量" prop="quantity">
            <el-input-number
              v-model="opForm.quantity"
              :min="1"
              controls-position="right"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item :label="orderNoLabel" prop="orderNo">
            <el-input v-model="opForm.orderNo" :placeholder="`请输入${orderNoLabel}`" />
          </el-form-item>
        </template>

        <!-- 调整：新库存数量 -->
        <el-form-item v-if="opMode === 'adjust'" label="新库存" prop="newQuantity">
          <el-input-number
            v-model="opForm.newQuantity"
            :min="0"
            controls-position="right"
            style="width: 100%"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="opDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="opSubmitting" @click="submitOperation">确定</el-button>
      </template>
    </el-dialog>

    <!-- 库存日志弹窗 -->
    <el-dialog v-model="logDialogVisible" :title="logTitle" width="820px">
      <el-table v-loading="logLoading" :data="logList" border stripe size="small">
        <el-table-column type="index" label="序号" width="55" align="center" />
        <el-table-column label="变更类型" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="changeTypeTag(row.changeType)" size="small">
              {{ changeTypeText(row.changeType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="beforeQuantity" label="变更前" width="90" align="right" />
        <el-table-column prop="afterQuantity" label="变更后" width="90" align="right" />
        <el-table-column prop="quantity" label="变更量" width="90" align="right">
          <template #default="{ row }">
            {{ row.quantity != null ? row.quantity : '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="orderNo" label="单号" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.orderNo || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="operator" label="操作人" width="110" show-overflow-tooltip />
        <el-table-column prop="createTime" label="时间" width="160" />
      </el-table>
      <div class="pagination">
        <el-pagination
          v-model:current-page="logQuery.pageNum"
          v-model:page-size="logQuery.pageSize"
          :page-sizes="[10, 20, 50]"
          :total="logTotal"
          layout="total, prev, pager, next"
          background
          @size-change="handleLogSizeChange"
          @current-change="handleLogCurrentChange"
        />
      </div>
      <el-empty v-if="!logLoading && !logList.length" description="暂无库存变更记录" />
    </el-dialog>
  </div>
</template>

<style scoped>
.stock-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.search-card :deep(.el-form-item) {
  margin-bottom: 0;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.low-stock {
  color: #f56c6c;
  font-weight: 600;
}
</style>
