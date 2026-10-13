<template>
  <div class="stock-page">
    <!-- 搜索栏 -->
    <el-card shadow="never" class="search-card">
      <el-form :model="query" inline @submit.prevent>
        <el-form-item label="药品名称">
          <DrugSearchInput
            v-model="query.keyword"
            placeholder="药品名称/编码/拼音"
            width="200px"
            @select="handleSearch"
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
          <el-checkbox v-model="showZero" @change="handleShowZeroChange">
            显示零库存
          </el-checkbox>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch"
            >搜索</el-button
          >
          <el-button :icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 表格区域 -->
    <el-card shadow="never" class="table-card">
      <div class="toolbar">
        <el-button type="success" :icon="Plus" @click="handleGlobalOp('in')">
          采购入库
        </el-button>
        <el-button
          type="success"
          :icon="UploadFilled"
          plain
          @click="handleImportIn"
        >
          导入采购单
        </el-button>
        <el-button
          type="primary"
          :icon="Edit"
          @click="handleGlobalOp('adjust')"
        >
          库存调整
        </el-button>
<el-button
          type="primary"
          :icon="Edit"
          @click="handleGlobalOp('out')"
        >
          处方出库
        </el-button>
        <el-button :icon="Refresh" @click="fetchList">刷新</el-button>
      </div>

      <el-table
        v-loading="loading"
        :data="list"
        border
        stripe
        style="width: 100%"
      >
        <el-table-column
          prop="drugCode"
          label="药品编码"
          min-width="130"
          fixed="left"
          show-overflow-tooltip
        />
        <el-table-column
          prop="drugName"
          label="药品名称"
          min-width="150"
          fixed="left"
          show-overflow-tooltip
        />

        <el-table-column
          prop="spec"
          label="规格"
          min-width="110"
          show-overflow-tooltip
        />
        <el-table-column prop="unit" label="单位" width="70" align="center" />
        <el-table-column
          prop="batchNo"
          label="批号"
          width="120"
          show-overflow-tooltip
        />

        <el-table-column label="有效期至" width="140" align="center">
          <template #default="{ row }">
            <span :class="{ 'expiry-warning': isNearExpiry(row.expiryDate) }">
              {{ row.expiryDate }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="当前库存" width="110" align="right">
          <template #default="{ row }">
            <span :class="{ 'low-stock': isLowStock(row) }">
              {{ row.quantity }}{{ row.unit }}
            </span>
          </template>
        </el-table-column>

        <el-table-column
          prop="pharmacyName"
          label="所属药房"
          min-width="140"
          show-overflow-tooltip
        />
        <el-table-column prop="lastUpdated" label="最后更新时间" width="200" />

        <el-table-column
          label="操作"
          width="200"
          fixed="right"
          class-name="action-column"
        >
          <template #default="{ row }">
            <el-button
              link
              type="success"
              size="small"
              @click="handleRowOp(row, 'in')"
            >
              入库
            </el-button>
            <!-- <el-button link type="warning" size="small" @click="handleRowOp(row, 'out')">
                出库
              </el-button>/ -->

            <el-dropdown @command="(cmd) => handleAction(cmd, row)">
              <el-button
                link
                type="primary"
                size="small"
                style="margin-left: 0"
              >
                更多<el-icon><ArrowDown /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="adjust">库存调整</el-dropdown-item>
                  <el-dropdown-item command="log">查看日志</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <MyPagination
  v-model:page-num="query.pageNum"
  v-model:page-size="query.pageSize"
  :total="total"
  @change="fetchList"
/>
    </el-card>

    <!-- 核心子组件：库存操作弹窗（入库/出库/调整） -->
    <StockOperationDialog
      v-model:visible="opDialog.visible"
      :mode="opDialog.mode"
      :row-data="opDialog.row"
      :pharmacy-options="pharmacyOptions"
      :show-pharmacy-select="showPharmacySelect"
      @success="fetchList"
    />

    <!-- 通用导入弹窗（带药房选择） -->
    <ImportDialog
      v-model="importVisible"
      title="导入采购单"
      upload-url="/stock/in/import"
      template-url="/stock/in/template"
      template-name="采购入库模板"
      :extra-params="{ pharmacyId: importInPharmacyId }"
      @success="fetchList"
    >
      <template #extra>
        <el-form-item
          v-if="showPharmacyFilter"
          label="药房"
          label-width="80px"
          style="margin-bottom: 12px"
        >
          <el-select
            v-model="importInPharmacyId"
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
      </template>
    </ImportDialog>

    <!-- 库存日志弹窗 -->
    <el-dialog v-model="logDialogVisible" :title="logTitle"   width="70%" 
  top="5vh">
      <el-table
        v-loading="logLoading"
        :data="logList"
        border
        stripe
        size="small"
      >
        <el-table-column type="index" label="序号" width="70" align="center" />
        <el-table-column
          prop="batchNo"
          label="批号"
          width="120"
          show-overflow-tooltip
        />
        <el-table-column
          prop="expiryDate"
          label="有效期至"
          width="110"
          align="center"
        />
        <el-table-column label="变更类型" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="changeTypeTag(row.changeType)" size="small">{{
              changeTypeText(row.changeType)
            }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="beforeQuantity"
          label="变更前"
          width="80"
          align="right"
        />
        <el-table-column
          prop="afterQuantity"
          label="变更后"
          width="80"
          align="right"
        />
        <el-table-column
          prop="changeQuantity"
          label="变更量"
          width="80"
          align="right"
        >
          <template #default="{ row }">{{
            row.changeQuantity != null ? row.changeQuantity : "-"
          }}</template>
        </el-table-column>
        <el-table-column
          prop="relatedOrderNo"
          label="单号"
          min-width="140"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{
            row.relatedOrderNo || "-"
          }}</template>
        </el-table-column>
        <el-table-column
          prop="operatorName"
          label="操作人"
          width="100"
          show-overflow-tooltip
        />
        <el-table-column prop="createTime" label="时间" width="160" />
      </el-table>
            <MyPagination
  v-model:page-num="logQuery.pageNum"
  v-model:page-size="logQuery.pageSize"
  :total="logTotal"
  @change="fetchLogs"
/>
      <el-empty
        v-if="!logLoading && !logList.length"
        description="暂无库存变更记录"
      />
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import {
  Search,
  Refresh,
  Plus,
  Edit,
  UploadFilled,
  ArrowDown,
} from "@element-plus/icons-vue";
import DrugSearchInput from "@/components/DrugSearchInput.vue";
import StockOperationDialog from "@/components/StockOperationDialog.vue";
import ImportDialog from "@/components/ImportDialog.vue";
import type { TableRow } from '@/types/table'

import {
  getStockPage,
  getStockLog,
  type Stock,
  type StockQuery,
  type StockLog,
  type StockLogQuery,
} from "@/api/stock";
import { getDrugList, type DrugOption } from "@/api/drug";
import { getPharmacyList, type PharmacyOption } from "@/api/pharmacy";
import { PAGINATION_DEFAULTS } from '@/config/pagination'
// ===== 下拉选项 =====
const drugOptions = ref<DrugOption[]>([]);
const pharmacyOptions = ref<PharmacyOption[]>([]);
const showPharmacySelect = computed(() => pharmacyOptions.value.length > 1);
const showPharmacyFilter = computed(() => pharmacyOptions.value.length > 1);

// ===== 查询条件 =====
const query = reactive<StockQuery>({
  pageNum: PAGINATION_DEFAULTS.pageNum,
  pageSize: PAGINATION_DEFAULTS.pageSize,
  keyword: "",
  pharmacyId: undefined,
  lowStock: false,
  showZero: false,
});
const showZero = ref(false);

// ===== 表格数据 =====
const list = ref<Stock[]>([]);
const total = ref(0);
const loading = ref(false);

// ===== 弹窗状态管理 =====
const opDialog = reactive({
  visible: false,
  mode: "in" as "in" | "out" | "adjust",
  row: null as Stock | null,
});

// ===== API 请求 =====
async function fetchList() {
  loading.value = true;
  try {
    const res = await getStockPage(query);
    list.value = res.records || [];
    total.value = res.total || 0;
  } catch (e) {
    console.error("查询库存列表失败:", e);
  } finally {
    loading.value = false;
  }
}

async function fetchOptions() {
  try {
    const [drugs, pharmacies] = await Promise.allSettled([
      getDrugList(),
      getPharmacyList(),
    ]);
    if (drugs.status === "fulfilled") drugOptions.value = drugs.value || [];
    if (pharmacies.status === "fulfilled")
      pharmacyOptions.value = pharmacies.value || [];
  } catch (e) {
    console.error("加载下拉选项失败:", e);
  }
}

// ===== 事件处理 =====
function handleSearch() {
  query.pageNum = 1;
  fetchList();
}

function handleReset() {
  query.keyword = "";
  query.pharmacyId = undefined;
  query.lowStock = false;
  query.showZero = false;
  showZero.value = false;
  query.pageNum = 1;
  fetchList();
}

function handleShowZeroChange() {
  query.showZero = showZero.value;
  query.pageNum = 1;
  fetchList();
}

function handleGlobalOp(mode: "in" | "out" | "adjust") {
  opDialog.mode = mode;
  opDialog.row = null;
  opDialog.visible = true;
}

function handleRowOp(row: TableRow<Stock>, mode: "in" | "out" | "adjust") {
  opDialog.mode = mode;
  opDialog.row = row;
  opDialog.visible = true;
}

function handleAction(cmd: string, row: TableRow<Stock>) {
  if (cmd === "adjust") {
    handleRowOp(row, "adjust");
  } else if (cmd === "log") {
    handleViewLog(row);
  }
}

// ===== 库存预警判断 =====
function isLowStock(row: TableRow<Stock>): boolean {
  if (row.minStockThreshold == null) return false;
  return row.quantity <= row.minStockThreshold;
}

function isNearExpiry(expiryDate: string): boolean {
  if (!expiryDate) return false;
  const expiry = new Date(expiryDate);
  const now = new Date();
  const diffDays = (expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays <= 90;
}

// ===== 导入采购单 =====
const importVisible = ref(false);
const importInPharmacyId = ref<number | undefined>(undefined);

function handleImportIn() {
  importInPharmacyId.value = undefined;
  importVisible.value = true;
}

// ===== 库存日志 =====
const logDialogVisible = ref(false);
const logList = ref<StockLog[]>([]);
const logTotal = ref(0);
const logLoading = ref(false);
const logQuery = reactive<StockLogQuery>({
  stockId: undefined,
  changeType: undefined,
  pageNum: PAGINATION_DEFAULTS.pageNum,
  pageSize: PAGINATION_DEFAULTS.pageSize,
});
const logTitle = ref("");

async function fetchLogs() {
  logLoading.value = true;
  try {
    const res = await getStockLog(logQuery);
    logList.value = res.records || [];
    logTotal.value = res.total || 0;
  } catch (e) {
    console.error("查询库存日志失败:", e);
  } finally {
    logLoading.value = false;
  }
}

function handleViewLog(row: Stock) {
  logQuery.stockId = row.id;
  logQuery.pageNum = 1;
  logTitle.value = `${row.drugName} - 批号 ${row.batchNo} 库存变更记录`;
  logDialogVisible.value = true;
  fetchLogs();
}


function changeTypeText(t: string): string {
  const map: Record<string, string> = {
    purchase_in: "采购入库",
    prescription_out: "处方出库",
    adjustment: "盘点调整",
    manual_adjust_out: "手动调整出库",
    manual_adjust_in: "手动调整入库",
    scrap: "报损",
    return: "退货",
  };
  return map[t] || t;
}
function changeTypeTag(
  t: string
): 'success' | 'warning' | 'info' | 'danger' | undefined {
  const map: Record<string, 'success' | 'warning' | 'info' | 'danger'> = {
    purchase_in: 'success',
    prescription_out: 'warning',
    adjustment: 'info',
    manual_adjust_out: 'warning',
    manual_adjust_in: 'success',
    scrap: 'danger',
    return: 'info'
  }
  return map[t] ?? 'info'
}

onMounted(() => {
  fetchOptions();
  fetchList();
});
</script>

<style scoped>
.stock-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.search-card :deep(.el-form-item) {
  margin-bottom: 0;
}
.toolbar {
  margin-bottom: 16px;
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
.expiry-warning {
  color: #e6a23c;
  font-weight: 600;
}
</style>
