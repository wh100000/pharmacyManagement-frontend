<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Search, Refresh, Plus } from '@element-plus/icons-vue'
import {
  getPharmacyPage,
  createPharmacy,
  updatePharmacy,
  deletePharmacy,
  enablePharmacy,
  disablePharmacy,
  type Pharmacy,
  type PharmacyQuery,
  type PharmacyForm
} from '@/api/pharmacy'

// ===== 查询条件 =====
const query = reactive<PharmacyQuery>({
  pageNum: 1,
  pageSize: 10,
  name: '',
  region: ''
})

// ===== 表格数据 =====
const list = ref<Pharmacy[]>([])
const total = ref(0)
const loading = ref(false)

// 加载列表
async function fetchList() {
  loading.value = true
  try {
    const res = await getPharmacyPage(query)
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
  query.name = ''
  query.region = ''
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
const form = reactive<PharmacyForm>({
  name: '',
  code: '',
  region: '',
  address: '',
  phone: ''
})
const formRules: FormRules<PharmacyForm> = {
  name: [{ required: true, message: '请输入药房名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入药房编码', trigger: 'blur' }],
  region: [{ required: true, message: '请输入所属区域', trigger: 'blur' }],
  address: [{ required: true, message: '请输入药房地址', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$|^0\d{2,3}-?\d{7,8}$/, message: '请输入正确的电话号码', trigger: 'blur' }
  ]
}
const dialogTitle = computed(() => (dialogMode.value === 'add' ? '新增药房' : '编辑药房'))

function resetForm() {
  form.id = undefined
  form.name = ''
  form.code = ''
  form.region = ''
  form.address = ''
  form.phone = ''
  formRef.value?.clearValidate()
}

function handleAdd() {
  resetForm()
  dialogMode.value = 'add'
  formDialogVisible.value = true
}

function handleEdit(row: Pharmacy) {
  resetForm()
  dialogMode.value = 'edit'
  form.id = row.id
  form.name = row.name
  form.code = row.code
  form.region = row.region
  form.address = row.address
  form.phone = row.phone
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

// ===== 删除 =====
async function handleDelete(row: Pharmacy) {
  try {
    await ElMessageBox.confirm(`确定删除药房「${row.name}」吗？`, '提示', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
    await deletePharmacy(row.id)
    ElMessage.success('删除成功')
    fetchList()
  } catch (e) {
    if (e !== 'cancel') console.error('删除药房失败:', e)
  }
}

// ===== 状态显示 =====
function statusTagType(status: number): 'success' | 'danger' {
  return status === 1 ? 'success' : 'danger'
}
function statusText(status: number): string {
  return status === 1 ? '正常' : '禁用'
}

onMounted(fetchList)
</script>

<template>
  <div class="pharmacy-page">
    <!-- 搜索栏 -->
    <el-card shadow="never" class="search-card">
      <el-form :model="query" inline @submit.prevent>
        <el-form-item label="药房名称">
          <el-input
            v-model="query.name"
            placeholder="请输入药房名称"
            clearable
            style="width: 200px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="区域">
          <el-input
            v-model="query.region"
            placeholder="请输入区域"
            clearable
            style="width: 160px"
            @keyup.enter="handleSearch"
          />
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
        <el-button type="primary" :icon="Plus" @click="handleAdd">新增药房</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe style="width: 100%">
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="id" label="药房ID" width="90" />
        <el-table-column prop="name" label="药房名称" min-width="160" show-overflow-tooltip />
        <el-table-column prop="code" label="编码" width="140" show-overflow-tooltip />
        <el-table-column prop="region" label="区域" width="120" show-overflow-tooltip />
        <el-table-column prop="address" label="地址" min-width="200" show-overflow-tooltip />
        <el-table-column prop="phone" label="电话" width="140" />
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button
              link
              :type="row.status === 1 ? 'warning' : 'success'"
              size="small"
              @click="handleToggleStatus(row)"
            >
              {{ row.status === 1 ? '禁用' : '启用' }}
            </el-button>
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
        <el-form-item label="编码" prop="code">
          <el-input v-model="form.code" placeholder="请输入药房编码" />
        </el-form-item>
        <el-form-item label="区域" prop="region">
          <el-input v-model="form.region" placeholder="请输入所属区域" />
        </el-form-item>
        <el-form-item label="地址" prop="address">
          <el-input v-model="form.address" placeholder="请输入药房地址" />
        </el-form-item>
        <el-form-item label="电话" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入联系电话" />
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
</style>
