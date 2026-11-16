<template>
  <div class="manufacturer-page">
    <!-- 搜索栏 -->
    <el-card shadow="never" class="search-card">
      <el-form :model="query" inline @submit.prevent>
        <el-form-item label="关键词">
          <el-input
            v-model="query.keyword"
            placeholder="厂商名称/编码"
            style="width: 200px"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <!-- <el-form-item label="厂商类型">
          <el-select
            v-model="query.type"
            placeholder="全部类型"
            clearable
            style="width: 160px"
          >
            <el-option
              v-for="item in manufacturerTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select
            v-model="query.status"
            placeholder="全部状态"
            clearable
            style="width: 120px"
          >
            <el-option label="启用" :value="1" />
            <el-option label="禁用" :value="0" />
          </el-select>
        </el-form-item> -->
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">搜索</el-button>
          <el-button :icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 表格 -->
    <el-card shadow="never" class="table-card">
      <div class="toolbar">
        <el-button type="primary" :icon="Plus" @click="handleAdd">新增厂商</el-button>
        <el-button type="success" :icon="UploadFilled" @click="handleImport">导入</el-button>
        <el-button type="success" :icon="UploadFilled" @click="handleImportRule">导入条码规则</el-button>
        <el-button :icon="Refresh" @click="fetchList">刷新</el-button>
      </div>

      <el-table
        v-loading="loading"
        :data="list"
        border
        stripe
        highlight-current-row
        style="width: 100%"
      >
        <el-table-column type="index" label="序号" width="70" align="center" />
        <el-table-column prop="manufacturerCode" label="厂商编码" min-width="140" show-overflow-tooltip />
        <el-table-column prop="manufacturerName" label="厂商名称" min-width="180" show-overflow-tooltip />
        <el-table-column label="厂商类型" width="120" align="center">
          <template #default="{ row }">
            <el-tag :type="manufacturerTypeTagMap[row.type] || 'info'">
              {{ typeLabel(row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="website" label="官网" min-width="180" show-overflow-tooltip />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click.stop="handleEdit(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click.stop="handleDelete(row)">删除</el-button>
            <el-button link type="primary" size="small" @click.stop="openRuleList(row)">条码规则</el-button>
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

    <!-- 通用导入弹窗 -->
    <ImportDialog
      v-model="importVisible"
      title="导入厂商"
      upload-url="/manufacturer/import"
      template-url="/manufacturer/template"
      template-name="厂商导入模板"
      @success="fetchList"
    />
        <ImportDialog
      v-model="importRuleVisible"
      title="导入条码规则"
      upload-url="/manufacturer/barcode-rule/import"
      template-url="/manufacturer/barcode-rule/template"
      template-name="条码规则导入模板"
    />

    <!-- 新增/编辑弹窗 -->
    <el-dialog
      v-model="formDialogVisible"
      :title="dialogTitle"
      width="600px"
      @closed="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="厂商编码" prop="manufacturerCode">
          <el-input v-model="form.manufacturerCode" placeholder="请输入厂商编码" />
        </el-form-item>
        <el-form-item label="厂商名称" prop="manufacturerName">
          <el-input v-model="form.manufacturerName" placeholder="请输入厂商名称" />
        </el-form-item>
        <el-form-item label="厂商类型" prop="type">
          <el-select
            v-model="form.type"
            placeholder="请选择厂商类型"
            style="width: 100%"
          >
            <el-option
              v-for="item in manufacturerTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="联系人" prop="contactPerson">
          <el-input v-model="form.contactPerson" placeholder="请输入联系人" />
        </el-form-item>
        <el-form-item label="联系电话" prop="contactPhone">
          <el-input v-model="form.contactPhone" placeholder="请输入联系电话" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="官网" prop="website">
          <el-input v-model="form.website" placeholder="请输入官网地址" />
        </el-form-item>
        <el-form-item label="地址" prop="address">
          <el-input v-model="form.address" placeholder="请输入地址" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input
            v-model="form.remark"
            type="textarea"
            :rows="2"
            placeholder="请输入备注"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>

    <!-- 删除提示弹窗 -->
    <el-dialog v-model="deleteDialogVisible" title="无法删除" width="480px">
      <div v-if="currentDeleteRow" class="delete-dialog-body">
        <p>厂商「<b>{{ currentDeleteRow.manufacturerName }}</b>」存在以下关联数据：</p>
        <ul class="ref-list">
          <li v-if="currentRefs.drugCount > 0">
            药品引用：{{ currentRefs.drugCount }} 个
          </li>
          <li v-if="currentRefs.deviceModelCount > 0">
            设备型号引用：{{ currentRefs.deviceModelCount }} 个
          </li>
        </ul>
        <p class="tip">
          请先解除以上关联，或改用<b>禁用</b>功能。
        </p>
      </div>
      <template #footer>
        <el-button type="primary" @click="deleteDialogVisible = false">知道了</el-button>
      </template>
    </el-dialog>

    <!-- 条码规则抽屉 -->
    <el-drawer
      v-model="ruleDrawerVisible"
      :title="`条码规则 - ${currentManufacturerName}`"
      size="720px"
    >
      <div style="margin-bottom: 12px">
        <el-button type="primary" :icon="Plus" size="small" @click="handleAddRule">
          新增规则
        </el-button>
        <el-button :icon="Refresh" size="small" @click="reloadRuleList">刷新</el-button>
      </div>

      <el-table
        v-loading="ruleLoading"
        :data="ruleList"
        border
        stripe
        size="small"
        highlight-current-row
      >
        <el-table-column type="index" label="序号" width="70" align="center" />
        <el-table-column prop="ruleName" label="规则名" min-width="140" />
        <el-table-column prop="ruleType" label="类型" width="90" align="center" />
        <el-table-column prop="barcodeLength" label="长度" width="70" align="center" />
        <el-table-column prop="priority" label="优先级" width="80" align="center" />
        <el-table-column prop="sample" label="示例条码" min-width="180" show-overflow-tooltip />
        <el-table-column label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click.stop="handleEditRule(row)">编辑</el-button>
            <el-button link type="warning" size="small" @click.stop="handleToggleRule(row)">
              {{ row.status === 1 ? '禁用' : '启用' }}
            </el-button>
            <el-button link type="danger" size="small" @click.stop="handleDeleteRule(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-empty v-if="!ruleLoading && !ruleList.length" description="暂无条码规则" />
    </el-drawer>

    <!-- 规则编辑弹窗 -->
    <RuleEditDialog
      v-model="ruleDialogVisible"
      :manufacturer-id="ruleManufacturerId"
      :edit-data="ruleEditData"
      @success="reloadRuleList"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import type { TableRow } from '@/types/table'
import { showError, showSuccess } from '@/utils/message'
import { Search, Refresh, Plus, UploadFilled, Download } from '@element-plus/icons-vue'
import {
  getManufacturerPage,
  createManufacturer,
  updateManufacturer,
  deleteManufacturer,
  toggleManufacturerStatus,
  manufacturerTypeOptions,
  getManufacturerReferences,
  manufacturerTypeTagMap,
  type Manufacturer,
  type ManufacturerQuery,
  type ManufacturerReferences,
  type ManufacturerForm
} from '@/api/manufacturer'
import RuleEditDialog from '@/components/RuleEditDialog.vue'
import ImportDialog from '@/components/ImportDialog.vue'
import { PAGINATION_DEFAULTS } from '@/config/pagination'
import {
  getRuleList,
  deleteRule,
  toggleRuleStatus,
  type ManufacturerBarcodeRule
} from '@/api/manufacturer-barcode-rule'

// ===== 条码规则 =====
const ruleDrawerVisible = ref(false)
const ruleList = ref<ManufacturerBarcodeRule[]>([])
const ruleLoading = ref(false)
const ruleManufacturerId = ref<number>(0)
const currentManufacturerName = ref('')

const ruleDialogVisible = ref(false)
const ruleEditData = ref<ManufacturerBarcodeRule | null>(null)

async function openRuleList(row: any) {
  ruleManufacturerId.value = row.id
  currentManufacturerName.value = row.manufacturerName
  ruleDrawerVisible.value = true
  await reloadRuleList()
}

async function reloadRuleList() {
  if (!ruleManufacturerId.value) return
  ruleLoading.value = true
  try {
    ruleList.value = await getRuleList(ruleManufacturerId.value)
  } catch (e) {
    console.error('加载条码规则失败:', e)
  } finally {
    ruleLoading.value = false
  }
}

function handleAddRule() {
  ruleEditData.value = null
  ruleDialogVisible.value = true
}

function handleEditRule(row: TableRow<ManufacturerBarcodeRule>) {
  ruleEditData.value = { ...row }
  ruleDialogVisible.value = true
}

async function handleToggleRule(row: TableRow<ManufacturerBarcodeRule>) {
  try {
    await toggleRuleStatus(row.id!)
    ElMessage.success(row.status === 1 ? '已禁用' : '已启用')
    reloadRuleList()
  } catch (e) {
    console.error('切换规则状态失败:', e)
  }
}

async function handleDeleteRule(row: TableRow<ManufacturerBarcodeRule>) {
  try {
    await ElMessageBox.confirm(
      `确定删除规则「${row.ruleName}」吗？`,
      '提示',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
    )
    await deleteRule(row.id!)
    ElMessage.success('删除成功')
    reloadRuleList()
  } catch (e: any) {
    if (e !== 'cancel') console.error('删除规则失败:', e)
  }
}

// ===== 查询条件 =====
const query = reactive<ManufacturerQuery>({
  pageNum: PAGINATION_DEFAULTS.pageNum,
  pageSize: PAGINATION_DEFAULTS.pageSize,
  keyword: '',
  type: undefined,
  status: undefined
})

const list = ref<Manufacturer[]>([])
const total = ref(0)
const loading = ref(false)

function typeLabel(type: string): string {
  return manufacturerTypeOptions.find(o => o.value === type)?.label ?? type
}

async function fetchList() {
  loading.value = true
  try {
    const res = await getManufacturerPage(query)
    list.value = res.records || []
    total.value = res.total || 0
  } catch (e) {
    console.error('查询厂商列表失败:', e)
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  query.pageNum = 1
  fetchList()
}

function handleReset() {
  query.keyword = ''
  query.type = undefined
  query.status = undefined
  query.pageNum = 1
  fetchList()
}


// ===== 启用/禁用 =====
async function handleToggleStatus(row: Manufacturer, val: boolean) {
  const newStatus = val ? 1 : 0
  try {
    await toggleManufacturerStatus(row.id, newStatus)
    row.status = newStatus
    showSuccess(val ? '已启用' : '已禁用')
  } catch (e) {
    console.error('切换状态失败:', e)
    fetchList()
  }
}

// ===== 删除弹窗 =====
const deleteDialogVisible = ref(false)
const currentDeleteRow = ref<Manufacturer | null>(null)
const currentRefs = ref<ManufacturerReferences>({
  drugCount: 0,
  deviceModelCount: 0
})

function showDeleteDialog(row: Manufacturer, refs: ManufacturerReferences) {
  currentDeleteRow.value = row
  currentRefs.value = refs
  deleteDialogVisible.value = true
}

// ===== 新增/编辑弹窗 =====
const formDialogVisible = ref(false)
const dialogMode = ref<'add' | 'edit'>('add')
const formRef = ref<FormInstance>()
const submitting = ref(false)
const form = reactive<ManufacturerForm>({
  manufacturerCode: '',
  manufacturerName: '',
  type: '',
  contactPerson: '',
  contactPhone: '',
  email: '',
  address: '',
  website: '',
  remark: '',
  status: 1
})

const formRules: FormRules<ManufacturerForm> = {
  manufacturerCode: [{ required: true, message: '请输入厂商编码', trigger: 'blur' }],
  manufacturerName: [{ required: true, message: '请输入厂商名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择厂商类型', trigger: 'change' }],
  email: [
    { type: 'email', message: '请输入正确的邮箱', trigger: 'blur' }
  ],
  contactPhone: [
    {
      pattern: /^1[3-9]\d{9}$|^0\d{2,3}-?\d{7,8}$/,
      message: '请输入正确的联系电话',
      trigger: 'blur'
    }
  ]
}

const dialogTitle = computed(() => (dialogMode.value === 'add' ? '新增厂商' : '编辑厂商'))

function resetForm() {
  form.id = undefined
  form.manufacturerCode = ''
  form.manufacturerName = ''
  form.type = ''
  form.contactPerson = ''
  form.contactPhone = ''
  form.email = ''
  form.address = ''
  form.website = ''
  form.remark = ''
  form.status = 1
  formRef.value?.clearValidate()
}

function handleAdd() {
  resetForm()
  dialogMode.value = 'add'
  formDialogVisible.value = true
}

function handleEdit(row: TableRow<Manufacturer>) {
  resetForm()
  dialogMode.value = 'edit'
  form.id = row.id
  form.manufacturerCode = row.manufacturerCode
  form.manufacturerName = row.manufacturerName
  form.type = row.type
  form.contactPerson = row.contactPerson || ''
  form.contactPhone = row.contactPhone || ''
  form.email = row.email || ''
  form.address = row.address || ''
  form.website = row.website || ''
  form.remark = row.remark || ''
  form.status = row.status
  formDialogVisible.value = true
}

async function submitForm() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    submitting.value = true
    try {
      if (dialogMode.value === 'add') {
        await createManufacturer(form)
        ElMessage.success('新增成功')
      } else {
        await updateManufacturer(form.id as number, form)
        ElMessage.success('编辑成功')
      }
      formDialogVisible.value = false
      fetchList()
    } catch (e) {
      console.error('保存厂商失败:', e)
    } finally {
      submitting.value = false
    }
  })
}

// ===== 删除 =====
async function handleDelete(row: TableRow<Manufacturer>) {
  try {
    const refs = await getManufacturerReferences(row.id)
    const hasRefs = refs.drugCount > 0 || refs.deviceModelCount > 0

    if (!hasRefs) {
      await ElMessageBox.confirm(
        `确定删除厂商「${row.manufacturerName}」吗？`,
        '提示',
        { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
      )
      await deleteManufacturer(row.id)
      ElMessage.success('删除成功')
      fetchList()
      return
    }

    showDeleteDialog(row, refs)
  } catch (e: any) {
    if (e !== 'cancel') {
      console.error('删除失败:', e)
    }
  }
}

// ===== 导入弹窗 =====
const importVisible = ref(false)
const importRuleVisible = ref(false)

function handleImport() {
  importVisible.value = true
}

function handleImportRule() {
  importRuleVisible.value = true
}

// ===== 生命周期 =====
onMounted(() => {
  fetchList()
})
</script>

<style scoped>
.manufacturer-page {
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

.delete-dialog-body {
  line-height: 1.8;
}

.ref-list {
  padding-left: 20px;
  margin: 8px 0;
  color: #f56c6c;
}

.tip {
  margin-top: 12px;
  color: #606266;
}

/* ===== 表格当前行高亮 ===== */
:deep(.el-table__body tr.current-row > td) {
  background-color: #e6f7ff !important;
}
:deep(.el-table__body tr.current-row.el-table__row--striped > td) {
  background-color: #e6f7ff !important;
}
:deep(.el-table__body tr.current-row > td:first-child) {
  border-left: 3px solid #409eff;
}
</style>