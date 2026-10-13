<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Search, Refresh, Plus } from '@element-plus/icons-vue'
import { PERM } from '@/constants/permission'
import type { TableRow } from '@/types/table'
import type { CascaderChangeValue } from '@/types/element-plus'
import {
  getPharmacyPage,
  createPharmacy,
  updatePharmacy,
  deletePharmacy,
  enablePharmacy,
  disablePharmacy,
  getPharmacyReferences,        
  cascadeDeletePharmacy,          
  type Pharmacy,
  type PharmacyQuery,
  type PharmacyForm,
  type PharmacyReferences        
} from '@/api/pharmacy'
import { getRegionTree, getRegionPath, type RegionNode } from '@/api/region'
import { PAGINATION_DEFAULTS } from '@/config/pagination'

// ===== 查询条件 =====
const query = reactive<PharmacyQuery>({
  pageNum: PAGINATION_DEFAULTS.pageNum,
  pageSize: PAGINATION_DEFAULTS.pageSize,
  keyword: '',
  regionCode: '',
  status: 1 
})

// ===== 表格数据 =====
const list = ref<Pharmacy[]>([])
const total = ref(0)
const loading = ref(false)

// 加载列表
async function fetchList() {
  loading.value = true
  try {
        const params: any = { ...query }
    // 去掉空字符串参数
    Object.keys(params).forEach(k => {
      if (params[k] === '' || params[k] == null) delete params[k]
    })
    const res = await getPharmacyPage(params)
    list.value = res.records || []
    total.value = res.total || 0
  } catch (e) {
    console.error('查询药房列表失败:', e)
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
  query.regionCode = ''
   query.status = 1 
   showDisabled.value = false 
  queryRegionPath.value = [] 
  query.pageNum = 1
  fetchList()
}


// ===== 新增/编辑弹窗 =====
const formDialogVisible = ref(false)
const dialogMode = ref<'add' | 'edit'>('add')
const formRef = ref<FormInstance>()
const submitting = ref(false)
const form = reactive<PharmacyForm>({
  name: '',
  regionCode: '',
  address: '',
  contactPhone: ''
})
const formRules: FormRules<PharmacyForm> = {
  name: [{ required: true, message: '请输入药房名称', trigger: 'blur' }],
  regionCode: [{ required: true, message: '请输入所属区域编码', trigger: 'blur' }],
  address: [
    { max: 200, message: '地址最多 200 字', trigger: 'blur' }
  ],
  contactPhone: [
    {  message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$|^0\d{2,3}-?\d{7,8}$/, message: '请输入正确的电话号码', trigger: 'blur' }
  ]
}
const dialogTitle = computed(() => (dialogMode.value === 'add' ? '新增药房' : '编辑药房'))
// ===== 查询条件里的区域级联 =====
const queryRegionPath = ref<string[]>([])
// 查询栏用：允许选任意一级
const queryCascaderProps = {
  value: 'code',
  label: 'name',
  children: 'children',
  checkStrictly: true,    // ← 允许选省/市/区
  emitPath: true
}


function resetForm() {
  form.id = undefined
  form.name = ''
  form.regionCode = ''
  form.address = ''
  form.contactPhone = ''
  formRef.value?.clearValidate()
}

function handleAdd() {
  resetForm()
  dialogMode.value = 'add'
  formDialogVisible.value = true
}

// ===== 区域级联 =====
const regionPath = ref<string[]>([])          // 例如 ['110000', '110100', '110101']
const regionOptions = ref<RegionNode[]>([])          // 省市区树

const cascaderProps = {
  value: 'code',
  label: 'name',
  children: 'children',
  checkStrictly: false,   // 必须选到区
  emitPath: true
}

async function handleEdit(row: TableRow<Pharmacy>) {
  resetForm()
  dialogMode.value = 'edit'
  form.id = row.id
  form.name = row.name

  form.regionCode = row.regionCode
  form.address = row.address
  form.contactPhone = row.contactPhone
    // 反显级联路径（需后端返回，或前端根据 code 匹配）
 // 用 code 反查级联路径
  if (row.regionCode) {
    try {
      regionPath.value = await getRegionPath(row.regionCode)
    } catch (e) {
      console.error('查询区域路径失败:', e)
      regionPath.value = []
    }
  }
  formDialogVisible.value = true
}

async function submitForm() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    submitting.value = true
    try {
      if (dialogMode.value === 'add') {
        await createPharmacy(form)
        ElMessage.success('新增成功')
      } else {
        await updatePharmacy(form.id as number, form)
        ElMessage.success('编辑成功')
      }
      formDialogVisible.value = false
      fetchList()
    } catch (e) {
      console.error('保存药房失败:', e)
    } finally {
      submitting.value = false
    }
  })
}
const showDisabled = ref(false) 
function handleShowDisabledChange(val: boolean) {
  query.status = val ? undefined : 1
  query.pageNum = 1
  fetchList()
}
// ===== 启用/禁用 =====
async function handleToggleStatus(row: Pharmacy) {
  const action = row.status === 1 ? '禁用' : '启用'
  try {
    await ElMessageBox.confirm(`确定${action}药房「${row.name}」吗？`, '提示', {
      type: 'warning',
      confirmButtonText: action,
      cancelButtonText: '取消'
    })
    if (row.status === 1) {
      await disablePharmacy(row.id)
    } else {
      await enablePharmacy(row.id)
    }
    ElMessage.success(`${action}成功`)
    fetchList()
  } catch (e) {
    if (e !== 'cancel') console.error(`${action}药房失败:`, e)
  }
}
// ===== 删除弹窗 =====
const deleteDialogVisible = ref(false)
const currentDeleteRow = ref<Pharmacy | null>(null)
const currentRefs = ref<PharmacyReferences>({
  orgRoleCount: 0,
  drugStockCount: 0,
  deviceCount: 0,
  prescriptionCount: 0
})
const deleteMode = ref<'block' | 'cascade'>('block')
const deleting = ref(false)

function showDeleteDialog(row: Pharmacy, refs: PharmacyReferences) {
  currentDeleteRow.value = row
  currentRefs.value = refs
  deleteMode.value = 'block'
  deleteDialogVisible.value = true
}

async function confirmCascadeDelete() {
  if (!currentDeleteRow.value) return

  try {
    await ElMessageBox.confirm(
      `确定级联删除药房「${currentDeleteRow.value.name}」及其所有关联数据吗？此操作不可恢复！`,
      '危险操作',
      {
        type: 'error',
        confirmButtonText: '确认删除',
        cancelButtonText: '取消'
      }
    )

    deleting.value = true
    await cascadeDeletePharmacy(currentDeleteRow.value.id)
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
// ===== 删除 =====
async function handleDelete(row: TableRow<Pharmacy>) {
  try {
    // 1. 先查关联
    const refs = await getPharmacyReferences(row.id)

    const hasRefs = refs.orgRoleCount > 0
                 || refs.drugStockCount > 0
                 || refs.deviceCount > 0
                 || refs.prescriptionCount > 0

    // 2. 无关联 → 直接删
    if (!hasRefs) {
      await ElMessageBox.confirm(
        `确定删除药房「${row.name}」吗？`,
        '提示',
        { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
      )
      await deletePharmacy(row.id)
      ElMessage.success('删除成功')
      fetchList()
      return
    }

    // 3. 有关联 → 弹选择框
    await showDeleteDialog(row, refs)

  } catch (e: any) {
    if (e !== 'cancel') {
      // 全局异常处理器已弹，这里兜底
      console.error('删除失败:', e)
    }
  }
}

// ===== 状态显示 =====
function statusTagType(status: number): 'success' | 'danger' {
  return status === 1 ? 'success' : 'danger'
}
function statusText(status: number): string {
  return status === 1 ? '正常' : '禁用'
}

// 区域选项加载（示例：实际从接口获取）
async function loadRegionOptions() {
    try {
    regionOptions.value = await getRegionTree()
  } catch (e) {
    console.error('加载行政区划失败:', e)
  }
}

// 级联变化：取最后一级编码写入 form.regionCode
function handleRegionChange(path: CascaderChangeValue | null) {
  form.regionCode = path && path.length ? path[path.length - 1] : ''
}
function handleQueryRegionChange(path: CascaderChangeValue | null) {
  query.regionCode = path && path.length ? path[path.length - 1] : ''
}


onMounted(() => {
  fetchList()
  loadRegionOptions()
})
</script>

<template>
  <div class="pharmacy-page">
    <!-- 搜索栏 -->
    <el-card shadow="never" class="search-card">
      <el-form :model="query" inline @submit.prevent>
        <el-form-item label="药房名称">
          <el-input
            v-model="query.keyword"
            placeholder="请输入药房名称"
            clearable
            style="width: 200px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
<el-form-item label="所属区域">
  <el-cascader
    v-model="queryRegionPath"
    :options="regionOptions"
    :props="queryCascaderProps"
    clearable
    filterable
    placeholder="请选择省/市/区"
    style="width: 260px"
    @change="handleQueryRegionChange"
  />
</el-form-item>
<!-- <el-form-item>
  <el-checkbox
    v-model="showDisabled"
    @change="handleShowDisabledChange"
  >
    显示禁用
  </el-checkbox>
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
        <el-button v-permission="PERM.PHARMACY_CREATE"  type="primary" :icon="Plus" @click="handleAdd">新增药房</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe style="width: 100%">
        <el-table-column type="index" label="序号" width="70" align="center" />
        <el-table-column prop="name" label="药房名称" min-width="100" show-overflow-tooltip />
        <el-table-column prop="code" label="编码" width="140" show-overflow-tooltip />
        <el-table-column prop="region" label="区域" width="200" show-overflow-tooltip />
        <el-table-column prop="address" label="地址" min-width="200" show-overflow-tooltip />
        <el-table-column prop="contactPhone" label="联系电话" width="140" />
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button v-permission="PERM.PHARMACY_EDIT"  link type="primary" size="small" @click="handleEdit(row)">编辑</el-button>
            <!-- <el-button
              link
              :type="row.status === 1 ? 'warning' : 'success'"
              size="small"
              @click="handleToggleStatus(row)"
            >
              {{ row.status === 1 ? '禁用' : '启用' }}
            </el-button> -->
            <el-button v-permission="PERM.PHARMACY_DELETE"  link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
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
<el-dialog
  v-model="deleteDialogVisible"
  title="删除药房"
  width="480px"
>
  <div v-if="currentDeleteRow" class="delete-dialog-body">
    <p>药房「<b>{{ currentDeleteRow.name }}</b>」存在以下关联数据：</p>
    <ul class="ref-list">
      <li v-if="currentRefs.orgRoleCount > 0">
        组织角色：{{ currentRefs.orgRoleCount }} 条
      </li>
      <li v-if="currentRefs.drugStockCount > 0">
        库存记录：{{ currentRefs.drugStockCount }} 条
      </li>
      <li v-if="currentRefs.deviceCount > 0">
        设备绑定：{{ currentRefs.deviceCount }} 台
      </li>
      <li v-if="currentRefs.prescriptionCount > 0">
        处方记录：{{ currentRefs.prescriptionCount }} 条
      </li>
    </ul>
    <p class="tip">请选择处理方式：</p>
    <el-radio-group v-model="deleteMode">
      <el-radio value="block">仅提示，我先手动处理</el-radio>
      <el-radio value="cascade">级联删除（数据一并删除）</el-radio>
    </el-radio-group>
    <p v-if="deleteMode === 'cascade'" class="danger-tip">
      ⚠️ 级联删除会同时删除库存、处方等数据，且不可恢复，请谨慎操作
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
    <el-button
      v-else
      type="primary"
      @click="deleteDialogVisible = false"
    >
      知道了
    </el-button>
  </template>
</el-dialog>
    <!-- 新增/编辑弹窗 -->
    <el-dialog
      v-model="formDialogVisible"
      :title="dialogTitle"
      width="520px"
      @closed="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="90px"
      >
        <el-form-item label="药房名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入药房名称" />
        </el-form-item>
         <el-form-item label="所属区域" prop="regionCode">
  <el-cascader
    v-model="regionPath"
    :options="regionOptions"
    :props="cascaderProps"
    clearable
    filterable
    placeholder="请选择省/市/区"
    style="width: 100%"
    @change="handleRegionChange"
  />
</el-form-item>

<el-form-item label="详细地址" prop="address">
  <el-input
    v-model="form.address"
    placeholder="请输入详细地址（街道、门牌号等）"
    clearable
  />
</el-form-item>
        <el-form-item label="联系电话" prop="contactPhone">
          <el-input v-model="form.contactPhone" placeholder="请输入联系电话" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.pharmacy-page {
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

.address-group {
  display: flex;
  gap: 8px;
  width: 100%;
}

.region-cascader {
  flex: 0 0 220px;
}

.detail-input {
  flex: 1;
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
