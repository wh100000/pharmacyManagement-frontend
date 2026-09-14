<template>
  <div class="drug-page">
    <!-- 搜索栏 -->
    <el-card shadow="never" class="search-card">
      <el-form :model="query" inline @submit.prevent>
    <el-form-item label="药品名称">
        <!-- <el-autocomplete
            v-model="query.drugName"
            :fetch-suggestions="querySearch"
            placeholder="请输入药品名称"
            style="width: 200px"
            clearable
            @select="handleSelect"
        /> -->

        <el-autocomplete
    v-model="query.drugName"
    :fetch-suggestions="querySearch"
    placeholder="请输入药品名称"
    style="width: 200px"
    clearable
    @select="handleSelect"
>
    <template #default="{ item }">
        <div class="drug-suggestion">
            <span class="drug-name">{{ item.value }}</span>
            <span class="drug-code">{{ item.drugCode }}</span>
            <span class="drug-spec">{{ item.spec }}</span>
        </div>
    </template>
</el-autocomplete>
    </el-form-item>
        <el-form-item label="分类">
          <el-select
            v-model="query.category"
            placeholder="全部分类"
            clearable
            style="width: 160px"
          >
            <el-option
              v-for="item in drugCategoryOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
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
        <el-button type="success" :icon="UploadFilled" @click="handleImport">导入</el-button>
        <el-button type="warning" :icon="Download" @click="handleExport">导出</el-button>
        <el-button type="info" :icon="Refresh" @click="fetchList">刷新</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe style="width: 100%">
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="drugCode" label="药品编码" min-width="140" show-overflow-tooltip />
        <el-table-column prop="drugName" label="药品名称" min-width="160" show-overflow-tooltip />
        <el-table-column label="分类" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="categoryTagType(row.category)">{{ row.category }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="spec" label="规格" min-width="130" show-overflow-tooltip />
        <el-table-column label="单价" width="110" align="right">
          <template #default="{ row }">
            {{ formatPrice(row.unitPrice) }}
          </template>
        </el-table-column>
        <el-table-column label="库存预警线" width="120" align="center">
          <template #default="{ row }">
            {{ row.alertLine }}{{ row.unit }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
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

    <!-- 导入弹窗 -->
    <el-dialog v-model="importDialogVisible" title="导入药品" width="520px">
      <el-upload
        ref="uploadRef"
        drag
        :auto-upload="false"
        :limit="1"
        accept=".xlsx,.xls"
        :on-change="handleFileChange"
        :on-remove="handleRemoveFile"
      >
        <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
        <div class="el-upload__text">
          将 Excel 文件拖到此处，或 <em>点击上传</em>
        </div>
        <template #tip>
          <div class="el-upload__tip">
            支持 .xlsx / .xls 格式
            <el-button link type="primary" size="small" @click="handleDownloadTemplate">
              下载模板
            </el-button>
          </div>
        </template>
      </el-upload>

      <div v-if="importResult" class="import-result">
        <el-divider />
        <div class="result-stats">
          <span class="success">成功：{{ importResult.successCount }}</span>
          <span class="fail">失败：{{ importResult.failCount }}</span>
          <span>总计：{{ importResult.total }}</span>
        </div>
        <div v-if="importResult.errors && importResult.errors.length" class="error-list">
          <div v-for="(err, idx) in importResult.errors" :key="idx" class="error-item">
            {{ err }}
          </div>
        </div>
      </div>

      <template #footer>
        <el-button @click="importDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="importLoading" @click="submitImport">
          开始导入
        </el-button>
      </template>
    </el-dialog>

    <!-- 新增/编辑弹窗 -->
    <el-dialog
      v-model="formDialogVisible"
      :title="dialogTitle"
      width="560px"
      @closed="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="药品编码" prop="drugCode">
          <el-input v-model="form.drugCode" placeholder="请输入药品编码" />
        </el-form-item>
        <el-form-item label="药品名称" prop="drugName">
          <el-input v-model="form.drugName" placeholder="请输入药品名称" />
        </el-form-item>
        <el-form-item label="药品分类" prop="category">
          <el-select
            v-model="form.category"
            placeholder="请选择分类"
            style="width: 100%"
          >
            <el-option
              v-for="item in drugCategoryOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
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
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="规格" prop="spec">
          <el-input v-model="form.spec" placeholder="请输入规格，如 0.25g×24片" />
        </el-form-item>
        <el-form-item label="单位" prop="unit">
          <el-input v-model="form.unit" placeholder="请输入单位，如 盒/瓶/片" />
        </el-form-item>
        <el-form-item label="功效" prop="efficacy">
          <el-input
            v-model="form.efficacy"
            type="textarea"
            :rows="2"
            placeholder="请输入功效说明"
          />
        </el-form-item>
        <el-form-item label="单价" prop="unitPrice">
          <el-input-number
            v-model="form.unitPrice"
            :min="0"
            :precision="2"
            controls-position="right"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="库存预警线" prop="alertLine">
          <el-input-number
            v-model="form.alertLine"
            :min="0"
            controls-position="right"
            style="width: 100%"
          />
        </el-form-item>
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
import { Search, Refresh, Plus, UploadFilled, Download } from '@element-plus/icons-vue'
import {
  getDrugPage,
  createDrug,
  updateDrug,
  deleteDrug,
  drugCategoryOptions,
  type Drug,
  type DrugQuery,
  type DrugForm,
  type ManufacturerOption
} from '@/api/drug'
import { getManufacturerList,searchDrugs  } from '@/api/drug'
import { downloadExcel } from '@/utils/download'
import { importExcel, isValidExcelFile, type ImportResult } from '@/utils/import'

// ===== 查询条件 =====
const query = reactive<DrugQuery>({
  pageNum: 1,
  pageSize: 10,
  drugName: '',
  category: undefined
})

// ===== 表格数据 =====
const list = ref<Drug[]>([])
const total = ref(0)
const loading = ref(false)

// ===== 厂商下拉选项 =====
const manufacturerOptions = ref<ManufacturerOption[]>([])

// ===== 导入相关 =====
const importDialogVisible = ref(false)
const importFile = ref<File | null>(null)
const importLoading = ref(false)
const importResult = ref<ImportResult | null>(null)

// 搜索建议
async function querySearch(queryString: string, cb: (data: any[]) => void) {
    if (!queryString || queryString.length < 1) {
        cb([])
        return
    }
    
    try {
        const data = await searchDrugs(queryString)
        // 转换为 el-autocomplete 需要的格式
        const suggestions = data.map(item => ({
            value: item.drugName,        // 显示名称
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

// 选择时触发
function handleSelect(item: any) {
    query.drugName = item.value
    // 可以同时填充其他字段
    console.log('选中药品:', item)
}


// 文件选择回调
function handleFileChange(file: any) {
  importFile.value = file.raw
  importResult.value = null
}

// 移除文件
function handleRemoveFile() {
  importFile.value = null
  importResult.value = null
}

// ===== 导出药品 =====
async function handleExport() {
  await downloadExcel('/drug/export', `药品数据_${new Date().toLocaleDateString()}`)
}

// ===== 导入 =====
function handleImport() {
  importDialogVisible.value = true
  importResult.value = null
  importFile.value = null
}

async function submitImport() {
  if (!importFile.value) {
    ElMessage.warning('请选择文件')
    return
  }

  // 校验文件类型
  if (!isValidExcelFile(importFile.value)) {
    ElMessage.error('请上传 Excel 文件（.xlsx 或 .xls）')
    return
  }

  // 校验文件大小（限制 10MB）
  if (importFile.value.size > 10 * 1024 * 1024) {
    ElMessage.error('文件大小不能超过 10MB')
    return
  }

  importLoading.value = true
  try {
    const result = await importExcel('/drug/import', importFile.value)

    if (result.failCount === 0) {
      ElMessage.success(`成功导入 ${result.successCount} 条数据`)
      fetchList()
      setTimeout(() => {
        importDialogVisible.value = false
      }, 1500)
    } else {
      ElMessage.warning(`成功 ${result.successCount} 条，失败 ${result.failCount} 条`)
      if (result.errors && result.errors.length > 0) {
        console.warn('导入错误详情:', result.errors)
      }
    }
    importResult.value = result
  } catch (e) {
    // 错误已由工具函数处理
  } finally {
    importLoading.value = false
  }
}

// ===== 下载模板 =====
async function handleDownloadTemplate() {
  await downloadExcel('/drug/template', '药品导入模板')
}

// ===== 加载列表 =====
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

// ===== 加载厂商下拉选项 =====
async function fetchManufacturerOptions() {
  try {
    const data = await getManufacturerList()
    manufacturerOptions.value = data || []
  } catch (e) {
    console.error('加载厂商列表失败:', e)
  }
}

function handleSearch() {
  query.pageNum = 1
  fetchList()
}

function handleReset() {
  query.drugName = ''
  query.category = undefined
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

// ===== 新增/编辑弹窗 =====
const formDialogVisible = ref(false)
const dialogMode = ref<'add' | 'edit'>('add')
const formRef = ref<FormInstance>()
const submitting = ref(false)
const form = reactive<DrugForm>({
  drugCode: '',
  drugName: '',
  category: '',
  manufacturerId: undefined,
  spec: '',
  unit: '',
  efficacy: '',
  unitPrice: undefined,
  alertLine: undefined
})

const formRules: FormRules<DrugForm> = {
  drugCode: [{ required: true, message: '请输入药品编码', trigger: 'blur' }],
  drugName: [{ required: true, message: '请输入药品名称', trigger: 'blur' }],
  category: [{ required: true, message: '请选择药品分类', trigger: 'change' }],
  spec: [{ required: true, message: '请输入药品规格', trigger: 'blur' }],
  unit: [{ required: true, message: '请输入单位', trigger: 'blur' }],
  unitPrice: [{ required: true, message: '请输入单价', trigger: 'blur' }],
  alertLine: [{ required: true, message: '请输入库存预警线', trigger: 'blur' }]
}

const dialogTitle = computed(() => (dialogMode.value === 'add' ? '新增药品' : '编辑药品'))

function resetForm() {
  form.id = undefined
  form.drugCode = ''
  form.drugName = ''
  form.category = ''
  form.manufacturerId = undefined
  form.spec = ''
  form.unit = ''
  form.efficacy = ''
  form.unitPrice = undefined
  form.alertLine = undefined
  formRef.value?.clearValidate()
}

function handleAdd() {
  resetForm()
  dialogMode.value = 'add'
  formDialogVisible.value = true
}

function handleEdit(row: Drug) {
  resetForm()
  dialogMode.value = 'edit'
  form.id = row.id
  form.drugCode = row.drugCode
  form.drugName = row.drugName
  form.category = row.category
  form.manufacturerId = row.manufacturerId
  form.spec = row.spec
  form.unit = row.unit
  form.efficacy = row.efficacy || ''
  form.unitPrice = row.unitPrice
  form.alertLine = row.alertLine
  formDialogVisible.value = true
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

// ===== 删除 =====
async function handleDelete(row: Drug) {
  try {
    await ElMessageBox.confirm(`确定删除药品「${row.drugName}」吗？`, '提示', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
    await deleteDrug(row.id)
    ElMessage.success('删除成功')
    fetchList()
  } catch (e) {
    if (e !== 'cancel') console.error('删除药品失败:', e)
  }
}

// ===== 显示辅助 =====
function categoryTagType(category: string): '' | 'success' | 'warning' | 'danger' | 'info' {
  const map: Record<string, '' | 'success' | 'warning' | 'danger' | 'info'> = {
    中成药: 'success',
    化学药: '',
    中药材: 'warning',
    生物制品: 'danger',
    医疗器械: 'info',
    保健品: 'success'
  }
  return map[category] ?? 'info'
}

function formatPrice(price: number): string {
  if (price === null || price === undefined) return '--'
  return `¥${Number(price).toFixed(2)}`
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

.import-result {
  margin-top: 12px;
}

.result-stats {
  display: flex;
  gap: 20px;
  font-size: 14px;
}

.result-stats .success {
  color: #67c23a;
}

.result-stats .fail {
  color: #f56c6c;
}

.error-list {
  max-height: 120px;
  overflow-y: auto;
  margin-top: 8px;
  padding: 8px 12px;
  background: #fef0f0;
  border-radius: 4px;
  font-size: 13px;
  color: #f56c6c;
}

.error-item {
  padding: 2px 0;
  border-bottom: 1px solid #fde2e2;
}

.error-item:last-child {
  border-bottom: none;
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
</style>