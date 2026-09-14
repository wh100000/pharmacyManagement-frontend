<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Search, Refresh, Plus } from '@element-plus/icons-vue'
import {
  getUserPage,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
  resetUserPassword, 
  type User,
  type UserQuery,
  type UserForm
} from '@/api/user'
import { getPharmacyList, type PharmacyOption } from '@/api/pharmacy'
import { getAllRoles } from '@/api/role'

// ===== 表格列配置 =====
const columns = [
  { label: '用户名', prop: 'username' },
  { label: '真实姓名', prop: 'realName' },
  { label: '角色', prop: 'roleType' },
  { label: '药房', prop: 'pharmacyName' },
  { label: '状态', prop: 'status' },
  { label: '操作', prop: 'action' }
]

// ===== 分页配置 =====
// ===== 查询条件 =====
const query = reactive<UserQuery>({
  pageNum: 1,
  pageSize: 10,
  username: '',
  realName: '',
  roleType: undefined
})

// ===== 表格数据 =====
const list = ref<User[]>([])
const total = ref(0)
const loading = ref(false)

// ===== 药房下拉选项 =====
const pharmacyOptions = ref<PharmacyOption[]>([])
// ===== 角色下拉选项 =====
const roleOptions = ref<{ label: string; value: string }[]>([])

// 加载列表
async function fetchList() {
  loading.value = true
  try {
    const res = await getUserPage(query)
    list.value = res.records || []
    total.value = res.total || 0
  } catch (e) {
    console.error('查询用户列表失败:', e)
  } finally {
    loading.value = false
  }
}

// 加载角色列表
// UserList.vue
async function fetchRoleOptions() {
    try {
        const data = await getAllRoles()
        roleOptions.value = data.map((item: any) => ({
            label: item.roleName,
            value: item.id  // ← 使用角色的 id
        }))
        console.log('角色选项:', roleOptions.value)
    } catch (e) {
        console.error('加载角色列表失败:', e)
    }
}

onMounted(() => {
    fetchRoleOptions()
})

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
  query.username = ''
  query.realName = ''
  query.roleType = undefined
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


// 表单数据
const form = reactive({
    id: undefined as number | undefined,
    username: '',
    password: '',
    realName: '',
    phone: '',
    email: '',
    roleType: '',           // 主角色（可选，默认第一个）
    roleIds: [] as number[], // 多角色ID列表
    pharmacyId: undefined as number | undefined,
    regionCode: ''
})
const dialogTitle = computed(() => (dialogMode.value === 'add' ? '新增用户' : '编辑用户'))

// 表单规则：新增时密码必填，编辑时密码留空表示不修改
const formRules = computed<FormRules<UserForm>>(() => ({
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password:
    dialogMode.value === 'add'
      ? [
          { required: true, message: '请输入密码', trigger: 'blur' },
          { min: 6, max: 20, message: '密码长度为 6-20 个字符', trigger: 'blur' }
        ]
      : [{ min: 6, max: 20, message: '密码长度为 6-20 个字符', trigger: 'blur' }],
  realName: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  email: [{ type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }],
  roleType: [{ required: true, message: '请选择角色', trigger: 'change' }]
}))

function resetForm() {
  form.id = undefined
  form.username = ''
  form.password = ''
  form.realName = ''
  form.phone = ''
  form.email = ''
    form.roleType = ''
    form.roleIds = []
  form.pharmacyId = undefined
  form.regionCode = ''
  formRef.value?.clearValidate()
}

function handleAdd() {
  resetForm()
  dialogMode.value = 'add'
  formDialogVisible.value = true
}

function handleEdit(row: User) {
  resetForm()
  dialogMode.value = 'edit'
  form.id = row.id
  form.username = row.username
  form.password = '' // 编辑时密码留空表示不修改
  form.realName = row.realName
  form.phone = row.phone
  form.email = row.email || ''
  form.roleType = row.roleType
  form.pharmacyId = row.pharmacyId
  form.region = row.region || ''
  formDialogVisible.value = true
}
async function submitForm() {
    if (!formRef.value) return
    await formRef.value.validate(async (valid) => {
        if (!valid) return
        submitting.value = true
        try {
            const submitData: any = {
              
                username: form.username,
                password: form.password,
                realName: form.realName,
                phone: form.phone,
                email: form.email,
                roleType: form.roleType || (form.roleIds.length > 0 ? String(form.roleIds[0]) : ''),
                roleIds: form.roleIds,
                pharmacyId: form.pharmacyId,
                regionCode: form.regionCode
            }
            if (form.id) {
                submitData.id = form.id
                submitData.status = form.status
            }
            
            if (dialogMode.value === 'add') {
                await createUser(submitData)
                ElMessage.success('新增成功')
            } else {
                await updateUser(form.id as number, submitData)
                ElMessage.success('编辑成功')
            }
            formDialogVisible.value = false
            fetchList()
        } catch (e) {
            console.error('保存用户失败:', e)
        } finally {
            submitting.value = false
        }
    })
}

// ===== 启用/禁用 =====
async function handleToggleStatus(row: User) {
  const action = row.status === 1 ? '禁用' : '启用'
  try {
    await ElMessageBox.confirm(`确定${action}用户「${row.username}」吗？`, '提示', {
      type: 'warning',
      confirmButtonText: action,
      cancelButtonText: '取消'
    })
    await toggleUserStatus(row.id)
    ElMessage.success(`${action}成功`)
    fetchList()
  } catch (e) {
    if (e !== 'cancel') console.error(`${action}用户失败:`, e)
  }
}

// ===== 重置密码 =====
const resetDialogVisible = ref(false)
const resetUsername = ref<string>('')
const newPassword = ref<string>('')
const resetting = ref(false)

async function handleResetPassword(row: User) {
  try {
    await ElMessageBox.confirm(
      `确定重置用户「${row.username}」的密码吗？`,
      '重置密码',
      {
        type: 'warning',
        confirmButtonText: '重置',
        cancelButtonText: '取消'
      }
    )
    resetting.value = true
    const res = await resetUserPassword(row.id)
    newPassword.value = res.password
    resetUsername.value = row.username
    resetDialogVisible.value = true
  } catch (e) {
    if (e !== 'cancel') console.error('重置密码失败:', e)
  } finally {
    resetting.value = false
  }
}

async function copyPassword() {
  try {
    await navigator.clipboard.writeText(newPassword.value)
    ElMessage.success('已复制新密码')
  } catch {
    ElMessage.warning('复制失败，请手动复制')
  }
}

// ===== 删除 =====
async function handleDelete(row: User) {
  try {
    await ElMessageBox.confirm(`确定删除用户「${row.username}」吗？`, '提示', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
    await deleteUser(row.id)
    ElMessage.success('删除成功')
    fetchList()
  } catch (e) {
    if (e !== 'cancel') console.error('删除用户失败:', e)
  }
}

// ===== 显示辅助 =====
function roleLabel(role: string): string {
  return roleOptions.find((r) => r.value === role)?.label || role
}
function statusTagType(status: number): 'success' | 'danger' {
  return status === 1 ? 'success' : 'danger'
}
function statusText(status: number): string {
  return status === 1 ? '正常' : '禁用'
}
function pharmacyDisplay(row: User): string {
  return row.pharmacyName || (row.pharmacyId ? `药房${row.pharmacyId}` : '未绑定')
}

onMounted(() => {
  fetchPharmacyOptions()
  fetchList()
})
</script>

<template>
  <div class="user-page">
    <!-- 搜索栏 -->
    <el-card shadow="never" class="search-card">
      <el-form :model="query" inline @submit.prevent>
        <el-form-item label="用户名">
          <el-input
            v-model="query.username"
            placeholder="请输入用户名"
            clearable
            style="width: 180px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="姓名">
          <el-input
            v-model="query.realName"
            placeholder="请输入姓名"
            clearable
            style="width: 160px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="角色">
          <el-select
            v-model="query.roleType"
            placeholder="全部角色"
            clearable
            style="width: 140px"
          >
            <el-option
              v-for="item in roleOptions"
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
        <el-button type="primary" :icon="Plus" @click="handleAdd">新增用户</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe style="width: 100%">
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="id" label="用户ID" width="90" />
        <el-table-column prop="username" label="用户名" min-width="130" show-overflow-tooltip />
        <el-table-column prop="realName" label="姓名" min-width="120" show-overflow-tooltip />
        <el-table-column prop="phone" label="手机号" width="140" />
        <el-table-column label="角色" width="100" align="center">
          <template #default="{ row }">
            <!-- <el-tag effect="plain">{{ roleLabel(row.roleType) }}</el-tag> -->
                  <el-tag
            v-for="role in row.roleNames"
            :key="role"
            size="small"
            style="margin-right: 4px"
        >
            {{ role }}
        </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="170" />
        <el-table-column label="操作" width="260" fixed="right">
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
            <el-button
              link
              type="primary"
              size="small"
              :loading="resetting"
              @click="handleResetPassword(row)"
            >
              重置密码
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
      width="560px"
      @closed="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="90px"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            :placeholder="dialogMode === 'edit' ? '留空表示不修改密码' : '请输入密码'"
          />
        </el-form-item>
        <el-form-item label="姓名" prop="realName">
          <el-input v-model="form.realName" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="请输入邮箱" />
        </el-form-item>
<el-form-item label="角色" prop="roleIds">
    <el-select
        v-model="form.roleIds"
        multiple
        placeholder="请选择角色"
        style="width: 100%"
    >
        <el-option
            v-for="item in roleOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
        />
    </el-select>
</el-form-item>
        <el-form-item label="药房" prop="pharmacyId">
          <el-select
            v-model="form.pharmacyId"
            placeholder="请选择所属药房"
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
        <el-form-item label="区域" prop="region">
          <el-input v-model="form.region" placeholder="请输入区域" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>

    <!-- 重置密码结果弹窗 -->
    <el-dialog v-model="resetDialogVisible" title="重置密码成功" width="460px">
      <el-alert
        type="success"
        :closable="false"
        show-icon
        :title="`用户「${resetUsername}」的新密码已生成，请妥善保管`"
        style="margin-bottom: 16px"
      />
      <el-form label-width="80px">
        <el-form-item label="新密码">
          <el-input v-model="newPassword" readonly>
            <template #append>
              <el-button @click="copyPassword">复制</el-button>
            </template>
          </el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button type="primary" @click="resetDialogVisible = false">知道了</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.user-page {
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
