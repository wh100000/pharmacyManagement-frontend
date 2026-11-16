<template>
  <div class="api-key-page">
    <!-- 搜索栏 -->
    <el-card shadow="never" class="search-card">
      <el-form :model="query" inline @submit.prevent>
        <el-form-item label="关键词">
          <el-input
            v-model="query.keyword"
            placeholder="应用名称/API Key"
            clearable
            style="width: 200px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable style="width: 120px">
            <el-option label="启用" :value="1" />
            <el-option label="禁用" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">搜索</el-button>
          <el-button :icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never">
      <div class="toolbar">
        <el-button type="primary" :icon="Plus" @click="handleAdd">生成 API Key</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe>
        <el-table-column type="index" label="序号" width="70" align="center" />
        <el-table-column prop="appName" label="应用名称" min-width="150" />
        <el-table-column prop="pharmacyName" label="绑定药房" width="140">
          <template #default="{ row }">
            {{ row.pharmacyName || '不限' }}
          </template>
        </el-table-column>
        <el-table-column prop="apiKey" label="API Key" min-width="260" show-overflow-tooltip />
        <el-table-column prop="contactPerson" label="联系人" width="100" />
        <el-table-column prop="contactPhone" label="联系电话" width="130" />
        <el-table-column prop="ipWhitelist" label="IP 白名单" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.ipWhitelist || '不限' }}
          </template>
        </el-table-column>
        <el-table-column prop="rateLimit" label="限流/分钟" width="100" align="center">
          <template #default="{ row }">
            {{ row.rateLimit || 60 }}
          </template>
        </el-table-column>
        <el-table-column prop="expireTime" label="过期时间" width="160">
          <template #default="{ row }">
            {{ row.expireTime || '永不过期' }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="300" fixed="right" class-name="action-column">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="handleCopy(row.apiKey)">
              复制
            </el-button>
            <el-button
              link
              :type="row.status === 1 ? 'warning' : 'success'"
              size="small"
              @click="handleToggleStatus(row)"
            >
              {{ row.status === 1 ? '禁用' : '启用' }}
            </el-button>

              <el-dropdown @command="(cmd) => handleAction(cmd, row)">
                <el-button link type="primary" size="small" style="margin-left: 0;">
                  更多<el-icon><ArrowDown /></el-icon>
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="editConfig">调整配置</el-dropdown-item>
                    <el-dropdown-item command="exportDoc">导出文档</el-dropdown-item>
                    <el-dropdown-item command="delete">删除</el-dropdown-item>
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

    <!-- 生成弹窗 -->
    <el-dialog v-model="dialogVisible" title="生成 API Key" width="520px" @closed="resetForm">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="应用名称" prop="appName">
          <el-input v-model="form.appName" placeholder="如：HIS系统" />
        </el-form-item>
        <el-form-item label="绑定药房" prop="pharmacyId">
          <el-select
            v-model="form.pharmacyId"
            placeholder="请选择药房（可空）"
            clearable
            filterable
            style="width: 100%"
          >
            <el-option
              v-for="p in pharmacyOptions"
              :key="p.id"
              :label="p.name"
              :value="p.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="联系人" prop="contactPerson">
          <el-input v-model="form.contactPerson" placeholder="请输入联系人" />
        </el-form-item>
        <el-form-item label="联系电话" prop="contactPhone">
          <el-input v-model="form.contactPhone" placeholder="请输入联系电话" />
        </el-form-item>
        <el-form-item label="IP 白名单" prop="ipWhitelist">
          <el-input
            v-model="form.ipWhitelist"
            type="textarea"
            :rows="2"
            placeholder="多个用逗号分隔，留空表示不限"
          />
        </el-form-item>
        <el-form-item label="限流/分钟" prop="rateLimit">
          <el-input-number v-model="form.rateLimit" :min="1" :max="10000" controls-position="right" />
        </el-form-item>
        <el-form-item label="过期时间" prop="expireTime">
          <el-date-picker
            v-model="form.expireTime"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            placeholder="留空表示永不过期"
            style="width: 100%"
          />
        </el-form-item>
<el-form-item label="允许接口" prop="permissions">
  <el-checkbox-group v-model="form.permissions">
    <el-checkbox value="stock:in">按批号入库</el-checkbox>
    <el-checkbox value="stock:out">按批号出库</el-checkbox>
    <el-checkbox value="stock:in-by-barcode">条码入库</el-checkbox>
    <el-checkbox value="stock:out-by-barcode">条码出库</el-checkbox>
    <!-- <el-checkbox value="stock:parse-barcode">条码解析</el-checkbox> -->
  </el-checkbox-group>
</el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">生成</el-button>
      </template>
    </el-dialog>

    <!-- 生成结果 -->
    <el-dialog v-model="resultVisible" title="生成成功" width="520px" :close-on-click-modal="false">
      <el-alert
        type="success"
        :closable="false"
        show-icon
        title="请立即保存 API Key，关闭后无法再次查看完整 Key"
      />
      <div class="result-box">
        <div class="result-item">
          <span class="label">应用名称：</span>
          <span>{{ resultData.appName }}</span>
        </div>
        <div class="result-item">
          <span class="label">API Key：</span>
          <span class="api-key">{{ resultData.apiKey }}</span>
          <el-button link type="primary" @click="handleCopy(resultData.apiKey)">复制</el-button>
        </div>
      </div>
      <template #footer>
        <el-button type="primary" @click="resultVisible = false">我已保存</el-button>
      </template>
    </el-dialog>

    <!-- 调整配置弹窗 -->
    <el-dialog v-model="configDialogVisible" title="调整配置" width="520px">
      <el-form :model="configForm" label-width="110px">
        <el-form-item label="应用名称">
          <el-input v-model="configForm.appName" disabled />
        </el-form-item>
        <el-form-item label="API Key">
          <el-input v-model="configForm.apiKey" disabled />
        </el-form-item>
        <el-form-item label="绑定药房">
          <el-select
            v-model="configForm.pharmacyId"
            placeholder="请选择药房（可空）"
            clearable
            filterable
            style="width: 100%"
          >
            <el-option
              v-for="p in pharmacyOptions"
              :key="p.id"
              :label="p.name"
              :value="p.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="IP 白名单">
          <el-input v-model="configForm.ipWhitelist" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="限流/分钟">
          <el-input-number v-model="configForm.rateLimit" :min="1" :max="10000" controls-position="right" />
        </el-form-item>
        <el-form-item label="过期时间">
          <el-date-picker
            v-model="configForm.expireTime"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            placeholder="留空表示永不过期"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="允许接口">
          <el-checkbox-group v-model="configForm.permissions">
            <el-checkbox value="stock:in">采购入库</el-checkbox>
            <el-checkbox value="stock:out">处方出库</el-checkbox>
              <el-checkbox value="stock:in-by-barcode">条码入库</el-checkbox>
  <el-checkbox value="stock:out-by-barcode">条码出库</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="configDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="configSubmitting" @click="submitConfig">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Search, Refresh,ArrowDown } from '@element-plus/icons-vue'
import type { TableRow } from '@/types/table'
import { getPharmacyList, type PharmacyOption } from '@/api/pharmacy'
import { PAGINATION_DEFAULTS } from '@/config/pagination'
import {
  getApiKeyPage,
  generateApiKey,
  updateApiKeyStatus,
  updateApiKeyConfig,
  deleteApiKey,
  exportApiKeyDoc,
  type ApiKey,
  type ApiKeyQuery,
  type ApiKeyForm
} from '@/api/apiKey'
function handleAction(cmd: string, row: TableRow<ApiKey>) {
  if (cmd === 'editConfig') {
    handleEditConfig(row)
  } else if (cmd === 'exportDoc') {
    handleExportDoc(row)
  } else if (cmd === 'delete') {
    handleDelete(row)
  }
}
// ===== 查询条件 =====
const query = reactive<ApiKeyQuery>({
  pageNum: PAGINATION_DEFAULTS.pageNum,
  pageSize: PAGINATION_DEFAULTS.pageSize,
  keyword: '',
  status: undefined
})

// ===== 表格数据 =====
const list = ref<ApiKey[]>([])
const total = ref(0)
const loading = ref(false)

// ===== 生成弹窗 =====
const dialogVisible = ref(false)
const formRef = ref<FormInstance>()
const submitting = ref(false)
const form = reactive<ApiKeyForm>({
  appName: '',
  contactPerson: '',
  contactPhone: '',
  ipWhitelist: '',
  rateLimit: 60,
  expireTime: undefined,
  remark: '',
  permissions: [],
  pharmacyId: undefined
})
const pharmacyOptions = ref<PharmacyOption[]>([])

async function fetchPharmacyOptions() {
  try {
    const data = await getPharmacyList()
    pharmacyOptions.value = data || []
  } catch (e) {
    console.error('加载药房列表失败:', e)
  }
}
const rules: FormRules<ApiKeyForm> = {
  appName: [{ required: true, message: '请输入应用名称', trigger: 'blur' }],
  contactPhone: [
    { pattern: /^1[3-9]\d{9}$|^0\d{2,3}-?\d{7,8}$/, message: '联系电话格式错误', trigger: 'blur' }
  ]
}

// ===== 生成结果弹窗 =====
const resultVisible = ref(false)
const resultData = reactive<ApiKey>({
  id: 0,
  apiKey: '',
  appName: '',
  status: 1
})

// ===== 调整配置弹窗 =====
const configDialogVisible = ref(false)
const configSubmitting = ref(false)
const configForm = reactive({
  id: 0,
  appName: '',
  apiKey: '',
pharmacyId: undefined as number | undefined,   
  ipWhitelist: '',
  rateLimit: 60,
  expireTime: undefined as string | undefined,
  permissions: [] as string[]
})

// ===== 加载列表 =====
async function fetchList() {
  loading.value = true
  try {
    const res = await getApiKeyPage(query)
    list.value = res.records || []
    total.value = res.total || 0
  } catch (e) {
    console.error('查询 API Key 列表失败:', e)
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
  query.status = undefined
  query.pageNum = 1
  fetchList()
}



// ===== 生成 =====
function handleAdd() {
  resetForm()
  dialogVisible.value = true
}

function resetForm() {
  form.appName = ''
  form.contactPerson = ''
  form.contactPhone = ''
  form.ipWhitelist = ''
  form.rateLimit = 60
  form.expireTime = undefined
  form.remark = ''
  form.permissions = []
  form.pharmacyId = undefined
  formRef.value?.clearValidate()
}
  

async function submitForm() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    submitting.value = true
    try {
      const res = await generateApiKey(form)
      resultData.id = res.id
      resultData.apiKey = res.apiKey
      resultData.appName = res.appName
      dialogVisible.value = false
      resultVisible.value = true
      fetchList()
    } catch (e) {
      console.error('生成 API Key 失败:', e)
    } finally {
      submitting.value = false
    }
  })
}

// ===== 调整配置 =====
function handleEditConfig(row: ApiKey) {
  configForm.id = row.id
  configForm.appName = row.appName
  configForm.apiKey = row.apiKey
  configForm.pharmacyId = row.pharmacyId || undefined
  configForm.ipWhitelist = row.ipWhitelist || ''
  configForm.rateLimit = row.rateLimit || 60
  configForm.expireTime = row.expireTime
  configForm.permissions = row.permissions ? JSON.parse(row.permissions) : []
  configDialogVisible.value = true
}

async function submitConfig() {
  configSubmitting.value = true
  try {
    await updateApiKeyConfig(configForm.id, {
      pharmacyId: configForm.pharmacyId,
      ipWhitelist: configForm.ipWhitelist,
      rateLimit: configForm.rateLimit,
      expireTime: configForm.expireTime,
      permissions: configForm.permissions
    })
    ElMessage.success('保存成功')
    configDialogVisible.value = false
    fetchList()
  } catch (e) {
    console.error('保存配置失败:', e)
  } finally {
    configSubmitting.value = false
  }
}

// ===== 复制 =====
async function handleCopy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success('已复制到剪贴板')
  } catch (e) {
    const input = document.createElement('input')
    input.value = text
    document.body.appendChild(input)
    input.select()
    document.execCommand('copy')
    document.body.removeChild(input)
    ElMessage.success('已复制到剪贴板')
  }
}

// ===== 切换状态 =====
async function handleToggleStatus(row: TableRow<ApiKey>) {
  const newStatus = row.status === 1 ? 0 : 1
  const action = newStatus === 1 ? '启用' : '禁用'
  try {
    await ElMessageBox.confirm(`确定${action}应用「${row.appName}」的 API Key 吗？`, '提示', {
      type: 'warning'
    })
    await updateApiKeyStatus(row.id, newStatus)
    ElMessage.success(`${action}成功`)
    fetchList()
  } catch (e) {
    if (e !== 'cancel') console.error(`${action}失败:`, e)
  }
}

// ===== 导出文档 =====
async function handleExportDoc(row: ApiKey) {
  try {
    const blob = await exportApiKeyDoc(row.id)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${row.appName}_接入文档.md`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (e) {
    console.error('导出文档失败:', e)
  }
}

// ===== 删除 =====
async function handleDelete(row: ApiKey) {
  try {
    await ElMessageBox.confirm(
      `确定删除应用「${row.appName}」的 API Key 吗？删除后该应用将无法调用接口。`,
      '警告',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
    )
    await deleteApiKey(row.id)
    ElMessage.success('删除成功')
    fetchList()
  } catch (e) {
    if (e !== 'cancel') console.error('删除失败:', e)
  }
}

onMounted(() => {
  fetchPharmacyOptions()
  fetchList()
})
</script>

<style scoped>
.api-key-page {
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

.result-box {
  margin-top: 20px;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 4px;
}

.result-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
  font-size: 14px;
}

.result-item .label {
  color: #909399;
  min-width: 80px;
}

.result-item .api-key {
  font-family: 'Courier New', monospace;
  color: #303133;
  font-weight: 600;
  word-break: break-all;
}
</style>