<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import type { TableRow } from '@/types/table'
import { Delete,Search, Refresh, Plus } from '@element-plus/icons-vue'
import { PERM } from '@/constants/permission'
import {
  getUserPage,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
  getUserReferences,
  resetUserPassword, 
  type User,
  type UserQuery,
  type UserReferences,
  type UserForm
} from '@/api/user'
import { getPharmacyList, type PharmacyOption } from '@/api/pharmacy'
import { getRoleList } from '@/api/role'
import { getRegionList, getRegionTree } from '@/api/region'
import { PAGINATION_DEFAULTS } from '@/config/pagination'
const regionOptions = ref<any[]>([])

async function fetchRegionOptions() {
  try {
    const data = await getRegionTree()   // ← 用 getRegionTree，不是 getRegionList
    regionOptions.value = data || []
  } catch (e) {
    console.error('加载区域失败:', e)
  }
}


// ===== 分页配置 =====
// ===== 查询条件 =====
const query = reactive<UserQuery>({
  pageNum: PAGINATION_DEFAULTS.pageNum,
  pageSize: PAGINATION_DEFAULTS.pageSize,
  keyword: '',
  status: undefined
})

// ===== 表格数据 =====
const list = ref<User[]>([])
const total = ref(0)
const loading = ref(false)

// ===== 药房下拉选项 =====
const pharmacyOptions = ref<PharmacyOption[]>([])
// ===== 角色下拉选项 =====
const roleOptions = ref<{ label: string; value: number; code: string }[]>([])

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
        const data = await getRoleList()
roleOptions.value = data.map(item => ({
  label: item.roleName,
  value: item.id,
  code: item.roleCode
}))
        console.log('角色选项:', roleOptions.value)
    } catch (e) {
        console.error('加载角色列表失败:', e)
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
  query.keyword = ''
  query.status = undefined
  query.pageNum = 1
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
    status: 1,
    orgRoles: [] as Array<{
    orgType: string       // PHARMACY / REGION
    orgId: string         // 药房ID 或 区域编码
    roleId: number | null // 角色ID
  }>
})
const dialogTitle = computed(() => (dialogMode.value === 'add' ? '新增用户' : '编辑用户'))

// 表单规则：新增时密码必填，编辑时密码留空表示不修改
const formRules = computed<FormRules<UserForm>>(() => ({
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value && value.trim().toLowerCase() === 'superadmin') {
          callback(new Error('SuperAdmin 是系统内置账号，不能使用'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  password:
    dialogMode.value === 'add'
      ? [
          { required: true, message: '请输入密码', trigger: 'blur' },
          { min: 6, max: 20, message: '密码长度为 6-20 个字符', trigger: 'blur' }
        ]
      : [{ min: 6, max: 20, message: '密码长度为 6-20 个字符', trigger: 'blur' }],
  realName: [{ message: '请输入姓名', trigger: 'blur' }],
  phone: [
    {  message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  email: [{ type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }],
}))

function resetForm() {
  form.id = undefined
  form.username = ''
  form.password = ''
  form.realName = ''
  form.phone = ''
  form.email = ''
  form.orgRoles = []
  formRef.value?.clearValidate()
  form.status = 1
}

function handleAdd() {
  resetForm()
  dialogMode.value = 'add'
   form.orgRoles = [{ orgType: 'PHARMACY', orgId: '', roleId: null }]
  formDialogVisible.value = true
}

function handleEdit(row: TableRow<User>) {
  const u = row as User
  resetForm()
  dialogMode.value = 'edit'
  form.id = u.id
  form.username = u.username
  form.password = '' // 编辑时密码留空表示不修改
  form.realName = u.realName
  form.phone = u.phone
  form.email = u.email || ''
  formDialogVisible.value = true
  form.status = u.status
   // 加载该用户的 orgRoles
  if (u.orgRoles && u.orgRoles.length) {
    form.orgRoles = u.orgRoles.map(r => ({
      orgType: r.orgType,
      orgId: r.orgId,
      roleId: r.roleId
    }))
  } else {
    form.orgRoles = [{ orgType: 'PHARMACY', orgId: '', roleId: null }]
  }
}

async function submitForm() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return

    // 校验 orgRoles
    for (const r of form.orgRoles) {
      if (!r.orgId || !r.roleId) {
        ElMessage.warning('组织角色信息不完整')
        return
      }
    }

    submitting.value = true
    try {
      const submitData: any = {
        username: form.username,
        realName: form.realName,
        phone: form.phone,
        email: form.email,
        status: form.status,
        orgRoles: form.orgRoles
      }

      // 只有新增才传密码
      if (dialogMode.value === 'add') {
        submitData.password = form.password
      }

      if (form.id) {
        submitData.id = form.id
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

const deleteDialogVisible = ref(false)                          // 显示控制
const currentDeleteRow = ref<User | null>(null)         // 当前行数据
const currentRefs = ref<UserReferences>({               // 关联统计
  orgRoleCount: 0,
  deviceMaintainerCount: 0
})

async function handleDelete(row: TableRow<User>) {
  try {
    // 1. 先查关联
    const refs = await getUserReferences(row.id)

    // 2. 新字段
    const hasRefs = refs.orgRoleCount > 0
                 || refs.deviceMaintainerCount > 0

    // 3. 无关联 → 直接删
    if (!hasRefs) {
      await ElMessageBox.confirm(
        `确定删除用户「${row.username}」吗？`,
        '提示',
        { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
      )
      await deleteUser(row.id)
      ElMessage.success('删除成功')
      fetchList()
      return
    }

    // 4. 有关联 → 弹提示框
    showDeleteDialog(row, refs)

  } catch (e: any) {
    if (e !== 'cancel') {
      console.error('删除失败:', e)
    }
  }
}
function showDeleteDialog(row: User, refs: UserReferences) {
  currentDeleteRow.value = row
  currentRefs.value = refs
  deleteDialogVisible.value = true
}
// ===== 启用/禁用 =====
async function handleToggleStatus(row: TableRow<User>) {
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

async function handleResetPassword(row: TableRow<User>) {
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
    if (!res || !res.password) {
    ElMessage.error('重置密码失败：返回数据异常')
    return
}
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



// ===== 显示辅助 =====

function statusTagType(status: number): 'success' | 'danger' {
  return status === 1 ? 'success' : 'danger'
}
function statusText(status: number): string {
  return status === 1 ? '正常' : '禁用'
}


// 添加一行
function addOrgRole() {
  form.orgRoles.push({
    orgType: 'PHARMACY',
    orgId: '',
    roleId: null
  })
}

// 切换组织类型时清空 orgId
function handleOrgTypeChange(item: { orgType: string; orgId: string; roleId: number | null }) {
  item.orgId = ''
}


onMounted(() => {
    fetchRegionOptions()
  fetchRoleOptions()
  fetchPharmacyOptions()
  fetchList()
})
</script>

<template>
  <div class="user-page">
    <!-- 搜索栏 -->
    <el-card shadow="never" class="search-card">
      <el-form :model="query" inline @submit.prevent>
        <el-form-item label="关键词">
  <el-input
    v-model="query.keyword"
    placeholder="用户名/姓名/手机号"
    clearable
    style="width: 200px"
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
        <el-button v-permission="PERM.USER_CREATE" type="primary" :icon="Plus" @click="handleAdd">新增用户</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe style="width: 100%">
        <el-table-column type="index" label="序号" width="70" align="center" />
        <!-- <el-table-column prop="id" label="用户ID" width="90" /> -->
        <el-table-column prop="username" label="用户名" min-width="130" show-overflow-tooltip />
        <el-table-column prop="realName" label="姓名" min-width="120" show-overflow-tooltip />
        <el-table-column prop="phone" label="手机号" width="140" />
        <el-table-column label="角色" width="140" align="center">
          <template #default="{ row }">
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
      <MyPagination
  v-model:page-num="query.pageNum"
  v-model:page-size="query.pageSize"
  :total="total"
  @change="fetchList"
/>
    </el-card>
<el-dialog v-model="deleteDialogVisible" title="无法删除" width="480px">
  <div v-if="currentDeleteRow" class="delete-dialog-body">
    <p>用户「<b>{{ currentDeleteRow.username }}</b>」存在以下关联数据：</p>
    <ul class="ref-list">
        <li v-if="currentRefs.orgRoleCount > 0">
    组织角色：{{ currentRefs.orgRoleCount }} 条
  </li>
  <li v-if="currentRefs.deviceMaintainerCount > 0">
    设备维护：{{ currentRefs.deviceMaintainerCount }} 条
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
<!-- <el-form-item label="主角色" prop="roleType">
  <el-select v-model="form.roleType" placeholder="请选择主角色" style="width: 100%">
    <el-option label="区域经理" value="region_manager" />
    <el-option label="药房管理员" value="pharmacy_admin" />
    <el-option label="维护员" value="maintainer" />
  </el-select>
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
</el-form-item> -->
<!-- 组织角色 -->
<el-form-item label="组织角色" required>
  <div style="width: 100%">
    <div
      v-for="(item, index) in form.orgRoles"
      :key="index"
      style="display: flex; gap: 8px; margin-bottom: 8px; align-items: center"
    >
      <el-select
        v-model="item.orgType"
        placeholder="类型"
        style="width: 100px"
        @change="handleOrgTypeChange(item)"
      >
        <el-option label="药房" value="PHARMACY" />
        <el-option label="区域" value="REGION" />
      </el-select>

      <el-select
        v-if="item.orgType === 'PHARMACY'"
        v-model="item.orgId"
        placeholder="选择药房"
        filterable
        style="flex: 1"
      >
        <el-option
          v-for="p in pharmacyOptions"
          :key="p.id"
          :label="p.name"
          :value="String(p.id)"
        />
      </el-select>

      <el-cascader
        v-else-if="item.orgType === 'REGION'"
        v-model="item.orgId"
        :options="regionOptions"
        :props="{ value: 'code', label: 'name', children: 'children', checkStrictly: true, emitPath: false }"
        filterable
        clearable
        placeholder="选择区域"
        style="flex: 1"
      />

      <el-select
        v-model="item.roleId"
        placeholder="选择角色"
        style="width: 150px"
      >
        <el-option
          v-for="r in roleOptions"
          :key="r.value"
          :label="r.label"
          :value="r.value"
        />
      </el-select>

      <el-button
        type="danger"
        :icon="Delete"
        circle
        size="small"
        @click="form.orgRoles.splice(index, 1)"
      />
    </div>

    <el-button type="primary" :icon="Plus" size="small" @click="addOrgRole">
      添加组织角色
    </el-button>
  </div>
</el-form-item>
</el-form> 
<!-- 超管：都不显示 -->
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
</style>
