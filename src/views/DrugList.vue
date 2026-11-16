<template>
  <div class="drug-page">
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
        <el-form-item label="厂商" >
          <el-select
            v-model="query.manufacturerId"
            placeholder="请选择厂商"
            filterable
            clearable
          >
            <el-option
              v-for="item in manufacturerOptions"
              :key="item.id"
              :label="item.manufacturerName + (item.manufacturerName ? ' (' + item.manufacturerName + ')' : '')"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">搜索</el-button>
          <el-button :icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 表格 -->
    <el-card shadow="never" class="table-card">
      <div class="toolbar">
        <el-button type="primary" :icon="Plus" @click="handleAdd">新增药品</el-button>
        <el-button v-permission="PERM.DRUG_IMPORT" type="success" :icon="UploadFilled" @click="handleImport">导入</el-button>
        <ExportButton @click="handleExport" />
        <el-button type="info" :icon="Refresh" @click="fetchList">刷新</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe style="width: 100%">
        <el-table-column type="index" label="序号" width="70" align="center" />
        <el-table-column prop="drugCode" label="药品编码" min-width="140" show-overflow-tooltip />
        <el-table-column prop="drugName" label="药品名称" min-width="160" show-overflow-tooltip />
        <el-table-column prop="manufacturerName" label="厂商名称" min-width="160" show-overflow-tooltip />
          <el-table-column prop="manufacturerDrugCode" label="厂商药品码" width="120" />
        <el-table-column prop="pinyinShort" label="简拼" width="90" align="center" />
        <el-table-column label="分类" width="150" align="center">
          <template #default="{ row }">
            <el-tag :type="categoryTagType(row.category)">{{ row.category }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="spec" label="规格" min-width="130" show-overflow-tooltip />
        <el-table-column label="单价" width="110" align="right">
          <template #default="{ row }">
            {{ formatPrice(row.price) }}
          </template>
        </el-table-column>
        <el-table-column label="库存预警线" width="120" align="center">
          <template #default="{ row }">
            {{ row.minStockThreshold }}{{ row.unit }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
              {{ row.status === 1 ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column v-if="hasAnyActionPermission" label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button v-permission="PERM.DRUG_DELETE" link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination">
      <MyPagination
  v-model:page-num="query.pageNum"
  v-model:page-size="query.pageSize"
  :total="total"
  @change="fetchList"
/>
      </div>
    </el-card>

    <!-- 通用导入弹窗（★ 已加厂商选择） -->
    <ImportDialog
      v-model="importVisible"
      title="导入药品"
      upload-url="/drug/import"
      template-url="/drug/template"
      template-name="药品导入模板"
      :extra-params="importExtraParams"
      :before-submit="beforeImportSubmit"
      @success="fetchList"
    >
      <template #extra>
        <el-form-item label="厂商" label-width="80px" required style="margin-bottom: 12px">
          <el-select
            v-model="importManufacturerId"
            placeholder="请选择厂商"
            filterable
            clearable
            style="width: 100%"
          >
            <el-option
              v-for="item in manufacturerOptions"
              :key="item.id"
              :label="item.manufacturerName + (item.manufacturerName ? ' (' + item.manufacturerName + ')' : '')"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
      </template>
    </ImportDialog>

    <!-- 删除弹窗 -->
    <el-dialog v-model="deleteDialogVisible" title="删除药品" width="480px">
      <div v-if="currentDeleteRow" class="delete-dialog-body">
        <p>药品「<b>{{ currentDeleteRow.drugName }}</b>」存在以下关联数据：</p>
        <ul class="ref-list">
          <li v-if="currentRefs.drugStockCount > 0">
            库存记录：{{ currentRefs.drugStockCount }} 条
          </li>
          <li v-if="currentRefs.prescriptionDetailCount > 0">
            处方引用：{{ currentRefs.prescriptionDetailCount }} 次
          </li>
        </ul>
        <p class="tip">请选择处理方式：</p>
        <el-radio-group v-model="deleteMode">
          <el-radio value="block">仅提示，我先手动处理</el-radio>
          <el-radio value="cascade">级联删除（数据一并删除）</el-radio>
        </el-radio-group>
        <p v-if="deleteMode === 'cascade'" class="danger-tip">
          ⚠️ 级联删除会同时删除库存、处方明细等数据，且不可恢复，请谨慎操作
        </p>
      </div>

      <template #footer>
        <el-button @click="deleteDialogVisible = false">取消</el-button>
        <el-button
          v-if="deleteMode === 'cascade'"
          type="danger"
          :loading="deleting"
          @click="confirmCascadeDelete"
        >
          确定级联删除
        </el-button>
        <el-button v-else type="primary" @click="deleteDialogVisible = false">
          知道了
        </el-button>
      </template>
    </el-dialog>

    <!-- 新增/编辑弹窗 -->
    <el-dialog
      v-model="formDialogVisible"
      :title="dialogTitle"
      width="620px"
      @closed="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="110px"
      >
        <el-form-item label="厂商" prop="manufacturerId">
          <el-select
            v-model="form.manufacturerId"
            placeholder="请选择厂商"
            clearable
            filterable
            style="width: 100%"
          >
            <el-option
              v-for="item in manufacturerOptions"
              :key="item.id"
              :label="item.manufacturerName"
              :value="item.id"
            />
          </el-select>
        </el-form-item>

        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="药品名称" prop="drugName">
              <el-input v-model="form.drugName" placeholder="请输入药品名称" @blur="handleNameBlur">
                <template #suffix>
                  <el-tooltip
                    v-if="dialogMode === 'edit'"
                    :content="syncPinyinOnEdit ? '已开启：改名称时同步拼音' : '已关闭：改名称时不同步拼音'"
                  >
                    <el-icon
                      style="cursor: pointer"
                      :style="{ color: syncPinyinOnEdit ? '#409eff' : '#c0c4cc' }"
                      @click="syncPinyinOnEdit = !syncPinyinOnEdit"
                    >
                      <Switch />
                    </el-icon>
                  </el-tooltip>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="拉丁名" prop="latinName">
              <el-input v-model="form.latinName" placeholder="中药用" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="拼音全拼">
              <el-input
                v-model="form.pinyinFull"
                :readonly="!pinyinEditable"
                placeholder="自动生成"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="拼音简拼">
              <el-input
                v-model="form.pinyinShort"
                :readonly="!pinyinEditable"
                placeholder="自动生成"
              >
                <template #suffix>
                  <el-tooltip :content="pinyinEditable ? '锁定拼音' : '手动修正拼音'">
                    <el-icon
                      style="cursor: pointer"
                      @click="pinyinEditable = !pinyinEditable"
                    >
                      <Edit v-if="!pinyinEditable" />
                      <Lock v-else />
                    </el-icon>
                  </el-tooltip>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="药品编码" prop="drugCode">
              <el-input v-model="form.drugCode" placeholder="请输入药品编码" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="大包装码" prop="manufacturerDrugCode">
              <el-input v-model="form.manufacturerDrugCode" placeholder="如：1102" clearable />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="规格" prop="spec">
              <el-select
                v-model="form.spec"
                placeholder="请选择或输入规格"
                filterable
                allow-create
                default-first-option
                clearable
                style="width: 100%"
              >
                <el-option v-for="opt in specOptions" :key="opt" :label="opt" :value="opt" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="单位" prop="unit">
              <el-select v-model="form.unit" placeholder="请选择单位" style="width: 100%">
                <el-option label="瓶" value="瓶" />
                <el-option label="袋" value="袋" />
                <el-option label="包" value="包" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="当量" prop="equivalent">
          <el-input-number
            v-model="form.equivalent"
            :min="0"
            :precision="4"
            :step="0.1"
            controls-position="right"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="保质期（月）" prop="shelfLifeMonths">
          <el-input-number
            v-model="form.shelfLifeMonths"
            :min="0"
            controls-position="right"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="库存预警线" prop="minStockThreshold">
          <el-input-number
            v-model="form.minStockThreshold"
            :min="0"
            controls-position="right"
            style="width: 100%"
          />
        </el-form-item>

        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="是否批号管理" prop="batchManaged">
              <el-radio-group v-model="form.batchManaged">
                <el-radio :value="1">是</el-radio>
                <el-radio :value="0">否</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="是否处方药" prop="isPrescription">
              <el-radio-group v-model="form.isPrescription">
                <el-radio :value="1">是</el-radio>
                <el-radio :value="0">否</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="formDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import type { TableRow } from '@/types/table'
import { Search, Refresh, Plus, UploadFilled, Edit, Lock, Switch } from '@element-plus/icons-vue'
import {
  getDrugPage,
  createDrug,
  updateDrug,
  deleteDrug,
  updateDrugStatus,
  drugCategoryOptions,
  drugFormOptions,
  storageConditionOptions,
  searchDrugs,
  type Drug,
  type DrugQuery,
  type DrugForm,
  getDrugReferences,
  cascadeDeleteDrug,
  type DrugReferences
} from '@/api/drug'
import { getManufacturerList, ManufacturerType, type ManufacturerOption } from '@/api/manufacturer'
import { downloadExcel } from '@/utils/download'
import Pinyin from 'js-pinyin'
import DrugSearchInput from '@/components/DrugSearchInput.vue'
import ImportDialog from '@/components/ImportDialog.vue'
import ExportButton from '@/components/ExportButton.vue'
import { PERM } from '@/constants/permission'
import { useHasPermission } from '@/directives/permission'
import { PAGINATION_DEFAULTS } from '@/config/pagination'
 const { hasAny } = useHasPermission()
const hasAnyActionPermission = hasAny([PERM.DRUG_EDIT, PERM.DRUG_DELETE])

// ===== 查询条件 =====
const query = reactive<DrugQuery>({
  pageNum: PAGINATION_DEFAULTS.pageNum,
  pageSize: PAGINATION_DEFAULTS.pageSize,
  keyword: '',
  category: undefined,
  manufacturerId: undefined,
  drugForm: undefined
})

// ===== 表格数据 =====
const list = ref<Drug[]>([])
const total = ref(0)
const loading = ref(false)

const specOptions = ['100g', '150g', '200g', '250g']

// ===== 厂商下拉选项 =====
const manufacturerOptions = ref<ManufacturerOption[]>([])

// ===== 拼音编辑态 =====
const pinyinEditable = ref(false)

// ===== 导入弹窗（★ 已加厂商选择） =====
const importVisible = ref(false)
const importManufacturerId = ref<number | undefined>()

const importExtraParams = computed(() => {
  const params: Record<string, any> = {}
  if (importManufacturerId.value) {
    params.manufacturerId = importManufacturerId.value
  }
  return params
})

function beforeImportSubmit(): boolean {
  if (!importManufacturerId.value) {
    ElMessage.warning('请先选择厂商')
    return false
  }
  return true
}

function handleImport() {
  importManufacturerId.value = undefined
  importVisible.value = true
}

// ===== 搜索建议 =====
async function querySearch(queryString: string, cb: (data: any[]) => void) {
  if (!queryString || queryString.length < 1) {
    cb([])
    return
  }
  try {
    const data = await searchDrugs(queryString)
    const suggestions = data.map(item => ({
      value: item.drugName,
      id: item.id,
      drugCode: item.drugCode,
      spec: item.spec
    }))
    cb(suggestions)
  } catch (e) {
    console.error('搜索药品失败:', e)
    cb([])
  }
}

function handleSelect(item: any) {
  query.keyword = item.value
}

// ===== 导出 =====
async function handleExport() {
  await downloadExcel('/drug/export', `药品数据_${new Date().toLocaleDateString()}`)
}

// ===== 列表 =====
async function fetchList() {
  loading.value = true
  try {
    const res = await getDrugPage(query)
    list.value = res.records || []
    total.value = res.total || 0
  } catch (e) {
    console.error('查询药品列表失败:', e)
  } finally {
    loading.value = false
  }
}

async function fetchManufacturerOptions() {
  try {
    const data = await getManufacturerList(ManufacturerType.DRUG)
    manufacturerOptions.value = Array.isArray(data) ? data : []
  } catch (e) {
    console.error('加载药品厂商失败:', e)
    manufacturerOptions.value = []
  }
}

function handleSearch() {
  query.pageNum = 1
  fetchList()
}

function handleReset() {
  query.keyword = ''
  query.category = undefined
  query.drugForm = undefined
  query.pageNum = 1
  fetchList()
}



// ===== 新增/编辑弹窗 =====
const formDialogVisible = ref(false)
const dialogMode = ref<'add' | 'edit'>('add')
const formRef = ref<FormInstance>()
const submitting = ref(false)

const form = reactive<DrugForm>({
  drugCode: '',
  drugName: '',
  manufacturerDrugCode: '',
  pinyinFull: '',
  pinyinShort: '',
  latinName: '',
  category: '中药配方颗粒',
  drugForm: 'granule',
  manufacturerId: undefined,
  spec: '',
  unit: '',
  equivalent: 1.0000,
  efficacy: '',
  price: 0,
  minStockThreshold: 10,
  batchManaged: 1,
  shelfLifeMonths: undefined,
  storageCondition: '',
  isPrescription: 0,
  status: 1,
  baseUnit: '',
  packUnit: '',
  packCount: 1
})

const formRules: FormRules<DrugForm> = {
  drugCode: [{ required: true, message: '请输入药品编码', trigger: 'blur' }],
  drugName: [{ required: true, message: '请输入药品名称', trigger: 'blur' }],
  category: [{ required: true, message: '请选择药品分类', trigger: 'change' }],
  spec: [{ required: true, message: '请输入药品规格', trigger: 'blur' }],
  unit: [{ required: true, message: '请输入单位', trigger: 'blur' }],
  price: [{ type: 'number', min: 0, message: '单价不能为负', trigger: 'blur' }],
  minStockThreshold: [{ type: 'number', min: 0, message: '预警线不能为负', trigger: 'blur' }]
}

const dialogTitle = computed(() => (dialogMode.value === 'add' ? '新增药品' : '编辑药品'))

const syncPinyinOnEdit = ref(false)

function handleNameBlur() {
  if (dialogMode.value === 'edit' && !syncPinyinOnEdit.value) return
  if (!form.drugName) {
    form.pinyinFull = ''
    form.pinyinShort = ''
    return
  }
  if (pinyinEditable.value) return

  form.pinyinFull = Pinyin.getFullChars(form.drugName)
  form.pinyinShort = Pinyin.getCamelChars(form.drugName)
}

function resetForm() {
  form.id = undefined
  form.drugCode = ''
  form.drugName = ''
  form.pinyinFull = ''
  form.pinyinShort = ''
  form.latinName = ''
  form.category = '中药配方颗粒'
  form.drugForm = 'granule'
  form.manufacturerId = undefined
  form.manufacturerDrugCode = ''
  form.spec = ''
  form.unit = ''
  form.equivalent = 1.0000
  form.efficacy = ''
  form.price = 0
  form.minStockThreshold = 0
  form.batchManaged = 1
  form.shelfLifeMonths = undefined
  form.storageCondition = ''
  form.isPrescription = 0
  form.status = 1
  pinyinEditable.value = false
  formRef.value?.clearValidate()
  form.baseUnit = ''
  form.packUnit = ''
  form.packCount = 1
}

function handleAdd() {
  resetForm()
  dialogMode.value = 'add'
  formDialogVisible.value = true
}

function handleEdit(row: TableRow<Drug>) {
  resetForm()
  dialogMode.value = 'edit'
  form.id = row.id
  form.drugCode = row.drugCode
  form.drugName = row.drugName
  form.pinyinFull = row.pinyinFull || ''
  form.pinyinShort = row.pinyinShort || ''
  form.latinName = row.latinName || ''
  form.category = row.category
  form.drugForm = row.drugForm || ''
  form.manufacturerId = row.manufacturerId
  form.manufacturerDrugCode = row.manufacturerDrugCode || ''
  form.spec = row.spec
  form.unit = row.unit
  form.equivalent = row.equivalent ?? 1.0000
  form.efficacy = row.efficacy || ''
  form.price = row.price ?? 0
  form.minStockThreshold = row.minStockThreshold ?? 0
  form.batchManaged = row.batchManaged ?? 1
  form.shelfLifeMonths = row.shelfLifeMonths
  form.storageCondition = row.storageCondition || ''
  form.isPrescription = row.isPrescription ?? 0
  form.status = row.status ?? 1
  formDialogVisible.value = true
  form.baseUnit = row.baseUnit || ''
  form.packUnit = row.packUnit || ''
  form.packCount = row.packCount || 1
}

async function submitForm() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    submitting.value = true
    try {
      if (dialogMode.value === 'add') {
        await createDrug(form)
        ElMessage.success('新增成功')
      } else {
        await updateDrug(form.id as number, form)
        ElMessage.success('编辑成功')
      }
      formDialogVisible.value = false
      fetchList()
    } catch (e) {
      console.error('保存药品失败:', e)
    } finally {
      submitting.value = false
    }
  })
}

// ===== 停用/启用 =====
async function handleToggleStatus(row: Drug) {
  const newStatus = row.status === 1 ? 0 : 1
  const action = newStatus === 1 ? '启用' : '停用'
  try {
    await ElMessageBox.confirm(`确定${action}药品「${row.drugName}」吗？`, '提示', {
      type: 'warning',
      confirmButtonText: '确定',
      cancelButtonText: '取消'
    })
    await updateDrugStatus(row.id, newStatus)
    ElMessage.success(`${action}成功`)
    fetchList()
  } catch (e) {
    if (e !== 'cancel') console.error(`${action}药品失败:`, e)
  }
}


// ===== 显示辅助 =====
function categoryTagType(
  category: string
): 'success' | 'warning' | 'danger' | 'info' | undefined {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'info'> = {
    中药配方颗粒: 'success',
    中药材: 'warning',
    中成药: 'success',
    // 化学药: 不配置，返回 undefined，el-tag 用默认样式
    生物制品: 'danger',
    医疗器械: 'info',
    保健品: 'success',
    其他: 'info'
  }
  return map[category]
}
function drugFormLabel(form: string): string {
  if (!form) return '-'
  return drugFormOptions.find(o => o.value === form)?.label ?? form
}

function formatPrice(price: number): string {
  if (price === null || price === undefined) return '--'
  return `¥${Number(price).toFixed(2)}`
}

// ===== 删除弹窗 =====
const deleteDialogVisible = ref(false)
const currentDeleteRow = ref<Drug | null>(null)
const currentRefs = ref<DrugReferences>({
  drugStockCount: 0,
  prescriptionDetailCount: 0
})
const deleteMode = ref<'block' | 'cascade'>('block')
const deleting = ref(false)

async function handleDelete(row: TableRow<Drug>) {
  try {
    const refs = await getDrugReferences(row.id)
    const hasRefs = refs.drugStockCount > 0 || refs.prescriptionDetailCount > 0

    if (!hasRefs) {
      await ElMessageBox.confirm(
        `确定删除药品「${row.drugName}」吗？`,
        '提示',
        { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
      )
      await deleteDrug(row.id)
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

function showDeleteDialog(row: Drug, refs: DrugReferences) {
  currentDeleteRow.value = row
  currentRefs.value = refs
  deleteMode.value = 'block'
  deleteDialogVisible.value = true
}

async function confirmCascadeDelete() {
  if (!currentDeleteRow.value) return

  try {
    await ElMessageBox.confirm(
      `确定级联删除药品「${currentDeleteRow.value.drugName}」及其所有关联数据吗？此操作不可恢复！`,
      '危险操作',
      {
        type: 'error',
        confirmButtonText: '确认删除',
        cancelButtonText: '取消'
      }
    )

    deleting.value = true
    await cascadeDeleteDrug(currentDeleteRow.value.id)
    ElMessage.success('级联删除成功')
    deleteDialogVisible.value = false
    fetchList()
  } catch (e: any) {
    if (e !== 'cancel') {
      console.error('级联删除失败:', e)
    }
  } finally {
    deleting.value = false
  }
}

// ===== 生命周期 =====
onMounted(() => {
  fetchManufacturerOptions()
  fetchList()
})
</script>

<style scoped>
.drug-page {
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

.drug-suggestion {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 4px 0;
}

.drug-name {
  font-weight: 500;
  color: #303133;
}

.drug-code {
  color: #909399;
  font-size: 12px;
}

.drug-spec {
  color: #c0c4cc;
  font-size: 12px;
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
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

.danger-tip {
  margin-top: 8px;
  color: #f56c6c;
  font-size: 13px;
}
</style>