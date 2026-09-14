<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Search, Refresh, Plus } from '@element-plus/icons-vue'
import {
  getDevicePage,
  createDevice,
  updateDevice,
  deleteDevice,
  generateActivationCode,
  activateDevice,
  bindPharmacy,
  type Device,
  type DeviceQuery,
  type DeviceForm
} from '@/api/device'
import { getPharmacyList, type PharmacyOption } from '@/api/pharmacy'

// ===== 查询条件 =====
const query = reactive<DeviceQuery>({
  pageNum: 1,
  pageSize: 10,
  deviceCode: '',
  status: undefined,
  pharmacyId: undefined
})

// ===== 表格数据 =====
const list = ref<Device[]>([])
const total = ref(0)
const loading = ref(false)

// ===== 药房下拉选项 =====
const pharmacyOptions = ref<PharmacyOption[]>([])

// 状态下拉选项
const statusOptions = [
  { label: '正常', value: 1 },
  { label: '停用', value: 0 }
]

// 加载列表
async function fetchList() {
  loading.value = true
  try {
    const res = await getDevicePage(query)
    list.value = res.records || []
    total.value = res.total || 0
  } catch (e) {
    console.error('查询设备列表失败:', e)
  } finally {
    loading.value = false
  }
}

// 加载药房下拉选项
async function fetchPharmacyOptions() {
  try {
    const data = await getPharmacyList()
    pharmacyOptions.value = data || []
  } catch (e) {
    console.error('加载药房列表失败:', e)
  }
}

function handleSearch() {
  query.pageNum = 1
  fetchList()
}

function handleReset() {
  query.deviceCode = ''
  query.status = undefined
  query.pharmacyId = undefined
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
const form = reactive<DeviceForm>({
  deviceCode: '',
  modelId: undefined,
  pharmacyId: undefined,
  location: ''
})
const formRules: FormRules<DeviceForm> = {
  deviceCode: [{ required: true, message: '请输入设备编号', trigger: 'blur' }],
  modelId: [{ required: true, message: '请输入型号ID', trigger: 'blur' }]
}
const dialogTitle = computed(() => (dialogMode.value === 'add' ? '新增设备' : '编辑设备'))

function resetForm() {
  form.id = undefined
  form.deviceCode = ''
  form.modelId = undefined
  form.pharmacyId = undefined
  form.location = ''
  formRef.value?.clearValidate()
}

function handleAdd() {
  resetForm()
  dialogMode.value = 'add'
  formDialogVisible.value = true
}

function handleEdit(row: Device) {
  resetForm()
  dialogMode.value = 'edit'
  form.id = row.id
  form.deviceCode = row.deviceCode
  form.modelId = row.modelId
  form.pharmacyId = row.pharmacyId
  form.location = row.location || ''
  formDialogVisible.value = true
}

async function submitForm() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    submitting.value = true
    try {
      if (dialogMode.value === 'add') {
        await createDevice(form)
        ElMessage.success('新增成功')
      } else {
        await updateDevice(form.id as number, form)
        ElMessage.success('编辑成功')
      }
      formDialogVisible.value = false
      fetchList()
    } catch (e) {
      console.error('保存设备失败:', e)
    } finally {
      submitting.value = false
    }
  })
}

// ===== 查看弹窗 =====
const viewDialogVisible = ref(false)
const viewData = ref<Device | null>(null)

function handleView(row: Device) {
  viewData.value = row
  viewDialogVisible.value = true
}

// ===== 删除 =====
async function handleDelete(row: Device) {
  try {
    await ElMessageBox.confirm(`确定删除设备「${row.deviceCode}」吗？`, '提示', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
    await deleteDevice(row.id)
    ElMessage.success('删除成功')
    fetchList()
  } catch (e) {
    // 用户取消或删除失败
    if (e !== 'cancel') console.error('删除设备失败:', e)
  }
}

// ===== 激活弹窗 =====
const activateDialogVisible = ref(false)
const activateDeviceId = ref<number>(0)
const activationCode = ref<string>('')
const activating = ref(false)

async function handleActivate(row: Device) {
  try {
    const res = await generateActivationCode(row.id)
    activationCode.value = res.activationCode
    activateDeviceId.value = row.id
    activateDialogVisible.value = true
  } catch (e) {
    console.error('生成激活码失败:', e)
  }
}

async function confirmActivate() {
  activating.value = true
  try {
    await activateDevice(activateDeviceId.value, { activationCode: activationCode.value })
    ElMessage.success('激活成功')
    activateDialogVisible.value = false
    fetchList()
  } catch (e) {
    console.error('激活设备失败:', e)
  } finally {
    activating.value = false
  }
}

async function copyCode() {
  try {
    await navigator.clipboard.writeText(activationCode.value)
    ElMessage.success('已复制激活码')
  } catch {
    ElMessage.warning('复制失败，请手动复制')
  }
}

// ===== 绑定药房弹窗 =====
const bindDialogVisible = ref(false)
const bindDeviceId = ref<number>(0)
const bindPharmacyId = ref<number | undefined>(undefined)
const binding = ref(false)

function handleBind(row: Device) {
  bindDeviceId.value = row.id
  bindPharmacyId.value = row.pharmacyId
  bindDialogVisible.value = true
}

async function confirmBind() {
  if (!bindPharmacyId.value) {
    ElMessage.warning('请选择药房')
    return
  }
  binding.value = true
  try {
    await bindPharmacy(bindDeviceId.value, { pharmacyId: bindPharmacyId.value })
    ElMessage.success('绑定成功')
    bindDialogVisible.value = false
    fetchList()
  } catch (e) {
    console.error('绑定药房失败:', e)
  } finally {
    binding.value = false
  }
}

// ===== 状态 Tag 显示 =====
function statusTagType(status: number) {
  return status === 1 ? 'success' : 'danger'
}
function statusText(status: number) {
  return status === 1 ? '正常' : '停用'
}
function activationTagType(activation: number) {
  return activation === 1 ? 'success' : 'info'
}
function activationText(activation: number) {
  return activation === 1 ? '已激活' : '未激活'
}
function pharmacyDisplay(row: Device) {
  return row.pharmacyName || (row.pharmacyId ? `药房${row.pharmacyId}` : '未绑定')
}

onMounted(() => {
  fetchPharmacyOptions()
  fetchList()
})
</script>

<template>
  <div class="device-page">
    <!-- 搜索栏 -->
    <el-card shadow="never" class="search-card">
      <el-form :model="query" inline @submit.prevent>
        <el-form-item label="设备编号">
          <el-input
            v-model="query.deviceCode"
            placeholder="请输入设备编号"
            clearable
            style="width: 200px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-select
            v-model="query.status"
            placeholder="全部"
            clearable
            style="width: 140px"
          >
            <el-option
              v-for="item in statusOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="所属药房">
          <el-select
            v-model="query.pharmacyId"
            placeholder="全部"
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
          <el-button type="primary" :icon="Search" @click="handleSearch">搜索</el-button>
          <el-button :icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 表格 -->
    <el-card shadow="never" class="table-card">
      <div class="toolbar">
        <el-button type="primary" :icon="Plus" @click="handleAdd">新增设备</el-button>
      </div>

      <el-table
        v-loading="loading"
        :data="list"
        border
        stripe
        style="width: 100%"
      >
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="deviceCode" label="设备编号" min-width="140" show-overflow-tooltip />
        <el-table-column label="型号" min-width="140">
          <template #default="{ row }">
            {{ row.modelName || `型号${row.modelId}` }}
          </template>
        </el-table-column>
        <el-table-column label="所属药房" min-width="140">
          <template #default="{ row }">
            {{ pharmacyDisplay(row) }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="激活状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="activationTagType(row.activationStatus)">
              {{ activationText(row.activationStatus) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="170" />
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="handleView(row)">查看</el-button>
            <el-button link type="primary" size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
            <el-button
              v-if="row.activationStatus === 0"
              link
              type="success"
              size="small"
              @click="handleActivate(row)"
            >
              激活
            </el-button>
            <el-button link type="warning" size="small" @click="handleBind(row)">
              绑定药房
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

    <!-- 新增/编辑弹窗 -->
    <el-dialog
      v-model="formDialogVisible"
      :title="dialogTitle"
      width="500px"
      @closed="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="90px"
      >
        <el-form-item label="设备编号" prop="deviceCode">
          <el-input v-model="form.deviceCode" placeholder="请输入设备编号" />
        </el-form-item>
        <el-form-item label="型号ID" prop="modelId">
          <el-input-number
            v-model="form.modelId"
            :min="1"
            controls-position="right"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="药房ID" prop="pharmacyId">
          <el-select
            v-model="form.pharmacyId"
            placeholder="请选择药房"
            clearable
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
        <el-form-item label="位置" prop="location">
          <el-input v-model="form.location" placeholder="请输入设备位置" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>

    <!-- 查看弹窗 -->
    <el-dialog v-model="viewDialogVisible" title="设备详情" width="560px">
      <el-descriptions v-if="viewData" :column="2" border>
        <el-descriptions-item label="ID">{{ viewData.id }}</el-descriptions-item>
        <el-descriptions-item label="设备编号">{{ viewData.deviceCode }}</el-descriptions-item>
        <el-descriptions-item label="型号">
          {{ viewData.modelName || viewData.modelId }}
        </el-descriptions-item>
        <el-descriptions-item label="所属药房">{{ pharmacyDisplay(viewData) }}</el-descriptions-item>
        <el-descriptions-item label="位置">{{ viewData.location || '-' }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="statusTagType(viewData.status)">{{ statusText(viewData.status) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="激活状态">
          <el-tag :type="activationTagType(viewData.activationStatus)">
            {{ activationText(viewData.activationStatus) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ viewData.createTime }}</el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button type="primary" @click="viewDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 激活弹窗 -->
    <el-dialog v-model="activateDialogVisible" title="设备激活" width="460px">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="请将下方激活码输入到设备端，确认后完成激活"
        style="margin-bottom: 16px"
      />
      <el-form label-width="80px">
        <el-form-item label="激活码">
          <el-input v-model="activationCode" readonly>
            <template #append>
              <el-button @click="copyCode">复制</el-button>
            </template>
          </el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="activateDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="activating" @click="confirmActivate">
          确认激活
        </el-button>
      </template>
    </el-dialog>

    <!-- 绑定药房弹窗 -->
    <el-dialog v-model="bindDialogVisible" title="绑定药房" width="460px">
      <el-form label-width="80px">
        <el-form-item label="选择药房">
          <el-select
            v-model="bindPharmacyId"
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
      </el-form>
      <template #footer>
        <el-button @click="bindDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="binding" @click="confirmBind">确认绑定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.device-page {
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
