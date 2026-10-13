<script setup lang="ts">
import { computed, onMounted, reactive, ref, nextTick } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import type { TableRow } from '@/types/table'
import { Search, Refresh, Plus } from '@element-plus/icons-vue'
import { PERM } from '@/constants/permission'
import {
  getRolePage,
  createRole,
  updateRole,
  deleteRole,
  getRoleReferences,
  type Role,
  type RoleQuery,
  type RoleReferences,
  type RoleForm
} from '@/api/role'
import {
  getPermissionTree,
  getRolePermissions,
  assignRolePermissions,
  type Permission
} from '@/api/permission'
import { PAGINATION_DEFAULTS } from '@/config/pagination'
// ===== 查询条件 =====
const query = reactive<RoleQuery>({
  pageNum: PAGINATION_DEFAULTS.pageNum,
  pageSize: PAGINATION_DEFAULTS.pageSize,
  keyword: '',
  status: undefined
})

// ===== 表格数据 =====
const list = ref<Role[]>([])
const total = ref(0)
const loading = ref(false)

// 加载列表
async function fetchList() {
  loading.value = true
  try {
    const res = await getRolePage(query)
    list.value = res.records || []
    total.value = res.total || 0
  } catch (e) {
    console.error('查询角色列表失败:', e)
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


// ===== 全选/全不选 =====
function handleCheckAll() {
    if (!permTreeRef.value) return
    const allKeys = getAllLeafNodeIds(permissionTree.value)
    permTreeRef.value.setCheckedKeys(allKeys)
}

function handleUncheckAll() {
    if (!permTreeRef.value) return
    permTreeRef.value.setCheckedKeys([])
}

// 获取所有叶子节点ID（只取正数ID）
function getAllLeafNodeIds(nodes: Permission[]): number[] {
    let keys: number[] = []
    nodes.forEach(node => {
        if (node.children && node.children.length > 0) {
            keys = keys.concat(getAllLeafNodeIds(node.children))
        } else if (node.id && typeof node.id === 'number' && node.id > 0) {
            keys.push(node.id)
        }
    })
    return keys
}

// 获取已选数量（只计算正数ID）
function getCheckedCount(): number {
    if (!permTreeRef.value) return 0
    const checked = permTreeRef.value.getCheckedKeys() || []
    return checked.filter((key: any) => typeof key === 'number' && key > 0).length
}

// 每次勾选变化时更新计数
function handleCheck() {
    // 计数会自动更新
}

// ===== 权限分配提交 =====
// 收集勾选的权限ID（只保留正数ID）
function getCheckedPermissionIds(): number[] {
    if (!permTreeRef.value) return []
    const checked = permTreeRef.value.getCheckedKeys() as number[]
    const halfChecked = permTreeRef.value.getHalfCheckedKeys() as number[]
    const all = [...checked, ...halfChecked]
    return all.filter(id => typeof id === 'number' && id > 0)
}

async function submitPermission() {
    if (!currentRole.value) return
    permSubmitting.value = true
    try {
        const permissionIds = getCheckedPermissionIds()
        console.log('提交的权限ID:', permissionIds)  // ← 调试，确认都是正数
        await assignRolePermissions(currentRole.value.id, permissionIds)
        ElMessage.success('权限分配成功')
        permDialogVisible.value = false
    } catch (e) {
        console.error('权限分配失败:', e)
    } finally {
        permSubmitting.value = false
    }
}

// 获取所有节点 key
function getAllNodeKeys(nodes: Permission[]): number[] {
    let keys: number[] = []
    nodes.forEach(node => {
        keys.push(node.id)
        if (node.children && node.children.length) {
            keys = keys.concat(getAllNodeKeys(node.children))
        }
    })
    return keys
}

const deleteDialogVisible = ref(false)
const currentDeleteRow = ref<Role | null>(null)
const currentRefs = ref<RoleReferences>({
  isSystem: false,
  orgRoleCount: 0,
  rolePermissionCount: 0
})
function showDeleteDialog(row: Role, refs: RoleReferences) {
  currentDeleteRow.value = row
  currentRefs.value = refs
  deleteDialogVisible.value = true
}
async function handleDelete(row: TableRow<Role>) {
  try {
    const refs = await getRoleReferences(row.id)

    // 系统内置 或 有引用 → 弹提示
    const hasRefs = refs.isSystem
                 || refs.orgRoleCount > 0
                 || refs.rolePermissionCount > 0

    if (!hasRefs) {
      await ElMessageBox.confirm(
        `确定删除角色「${row.roleName}」吗？`,
        '提示',
        { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
      )
      await deleteRole(row.id)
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
// ===== 新增/编辑弹窗 =====
const formDialogVisible = ref(false)
const dialogMode = ref<'add' | 'edit'>('add')
const currentIsSystem = ref(false)   
const formRef = ref<FormInstance>()
const submitting = ref(false)
const form = reactive<RoleForm>({
  roleCode: '',
  roleName: '',
  description: ''
})
const formRules: FormRules<RoleForm> = {
  roleCode: [{ required: true, message: '请输入角色编码', trigger: 'blur' }],
  roleName: [{ required: true, message: '请输入角色名称', trigger: 'blur' }]
}
const dialogTitle = computed(() => (dialogMode.value === 'add' ? '新增角色' : '编辑角色'))

function resetForm() {
  form.id = undefined
  form.roleCode = ''
  form.roleName = ''
  form.description = ''
  formRef.value?.clearValidate()
  currentIsSystem.value = false  
}

function handleAdd() {
  resetForm()
  dialogMode.value = 'add'
  formDialogVisible.value = true
}

function handleEdit(row: TableRow<Role>) {
  resetForm()
  dialogMode.value = 'edit'
  form.id = row.id
  form.roleCode = row.roleCode
  form.roleName = row.roleName
  form.description = row.description || ''
  currentIsSystem.value = row.isSystem === 1
  formDialogVisible.value = true
}

async function submitForm() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    submitting.value = true
    try {
      if (dialogMode.value === 'add') {
        await createRole(form)
        ElMessage.success('新增成功')
      } else {
        await updateRole(form.id as number, form)
        ElMessage.success('编辑成功')
      }
      formDialogVisible.value = false
      fetchList()
    } catch (e) {
      console.error('保存角色失败:', e)
    } finally {
      submitting.value = false
    }
  })
}



// ===== 权限分配弹窗 =====
const permDialogVisible = ref(false)
const permTreeRef = ref()
const permissionTree = ref<Permission[]>([])
const permTreeLoading = ref(false)
const permSubmitting = ref(false)
const currentRole = ref<Role | null>(null)

// 树节点 props：以 id 为节点 key，label 显示名称，children 子节点
const treeProps = {
  label: 'permissionName',
  children: 'children'
}

// 加载权限树
async function fetchPermissionTree() {
  if (permissionTree.value.length) return
  permTreeLoading.value = true
  try {
    permissionTree.value = (await getPermissionTree()) || []
  } catch (e) {
    console.error('加载权限树失败:', e)
  } finally {
    permTreeLoading.value = false
  }
}

async function handleAssignPermission(row: TableRow<Role>) {
  currentRole.value = row
  permDialogVisible.value = true
  await fetchPermissionTree()
  // 加载角色已有权限并回显勾选
  permTreeLoading.value = true
  try {
    const checkedIds = await getRolePermissions(row.id)
    console.log('角色已有权限ID:', checkedIds)  
    await nextTick()
    permTreeRef.value?.setCheckedKeys(checkedIds || [])
  } catch (e) {
    console.error('加载角色权限失败:', e)
  } finally {
    permTreeLoading.value = false
  }
}



onMounted(fetchList)
</script>

<template>
  <div class="role-page">
    <!-- 搜索栏 -->
    <el-card shadow="never" class="search-card">
      <el-form :model="query" inline @submit.prevent>
       <el-form-item label="关键词">
  <el-input
    v-model="query.keyword"
    placeholder="角色名称/编码"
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
        <el-button type="primary" :icon="Plus" @click="handleAdd">新增角色</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe style="width: 100%">
        <el-table-column label="类型" width="100" align="center">
  <template #default="{ row }">
    <el-tag v-if="row.isSystem === 1" type="warning" size="small">系统</el-tag>
    <el-tag v-else type="info" size="small">自定义</el-tag>
  </template>
</el-table-column>
        <!-- <el-table-column type="index" label="序号" width="60" align="center" /> -->
        <el-table-column prop="id" label="角色ID" width="90" />
        <el-table-column prop="roleCode" label="角色编码" width="160" show-overflow-tooltip />
        <el-table-column prop="roleName" label="角色名称" min-width="140" show-overflow-tooltip />
        <el-table-column prop="description" label="角色描述" min-width="200" show-overflow-tooltip />
        <el-table-column prop="createTime" label="创建时间" width="170" />
        <el-table-column label="操作" width="240" fixed="right">
          <template #default="{ row }">
            <el-button
              link
              type="success"
              size="small"
              @click="handleAssignPermission(row)"
            >
              分配权限
            </el-button>
            <el-button v-permission="PERM.ROLE_EDIT"  link type="primary" size="small" 
            :disabled="row.isSystem === 1"
            @click="handleEdit(row)">编辑</el-button>
            <el-button v-permission="PERM.ROLE_DELETE"  link type="danger" size="small" 
            :disabled="row.isSystem === 1"
            @click="handleDelete(row)">删除</el-button>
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
        <el-form-item label="角色编码" prop="code">
          <el-input v-model="form.roleCode" placeholder="请输入角色编码，如 admin" />
        </el-form-item>
        <el-form-item label="角色名称" prop="name">
          <el-input v-model="form.roleName" placeholder="请输入角色名称，如 管理员" />
        </el-form-item>
        <el-form-item label="角色描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="3"
            placeholder="请输入角色描述"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>
<el-dialog v-model="deleteDialogVisible" title="无法删除" width="480px">
  <div v-if="currentDeleteRow" class="delete-dialog-body">
    <p>角色「<b>{{ currentDeleteRow.roleName }}</b>」存在以下情况：</p>
    <ul class="ref-list">
      <li v-if="currentRefs.isSystem" class="system-tip">
        ⚠️ 系统内置角色，不能删除
      </li>
      <li v-if="currentRefs.orgRoleCount > 0">
        组织角色：{{ currentRefs.orgRoleCount }} 个
      </li>
      <li v-if="currentRefs.rolePermissionCount > 0">
        已分配权限：{{ currentRefs.rolePermissionCount }} 个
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
    <!-- 权限分配弹窗 -->
<el-dialog
    v-model="permDialogVisible"
    :title="`分配权限 - ${currentRole?.roleName || ''}`"
    width="560px"
>
    <div class="perm-tree-wrap">
        <!-- 全选/全不选 工具栏 -->
        <div class="perm-toolbar">
            <el-button size="small" @click="handleCheckAll">全选</el-button>
            <el-button size="small" @click="handleUncheckAll">全不选</el-button>
            <span class="perm-count">已选 {{ getCheckedCount() }} 项</span>
        </div>
        
        <div v-loading="permTreeLoading" class="perm-tree-container">
            <el-tree
                ref="permTreeRef"
                :data="permissionTree"
                :props="treeProps"
                node-key="id"
                show-checkbox
                default-expand-all
                :expand-on-click-node="false"
                @check="handleCheck"
            />
            <el-empty
                v-if="!permTreeLoading && !permissionTree.length"
                description="暂无权限数据"
            />
        </div>
    </div>
    
    <template #footer>
        <el-button @click="permDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="permSubmitting" @click="submitPermission">
            确认分配
        </el-button>
    </template>
</el-dialog>
  </div>
</template>

<style scoped>
.role-page {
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

.perm-tree-wrap {
  max-height: 420px;
  overflow-y: auto;
  padding: 8px 12px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
}

.perm-tree-wrap::-webkit-scrollbar {
  width: 6px;
}
.perm-tree-wrap::-webkit-scrollbar-thumb {
  background: #c0c4cc;
  border-radius: 3px;
}
.perm-toolbar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 12px;
    background: #f5f7fa;
    border-radius: 6px 6px 0 0;
    border-bottom: 1px solid #e4e7ed;
}

.perm-count {
    margin-left: auto;
    font-size: 13px;
    color: #909399;
}

.perm-tree-container {
    max-height: 420px;
    overflow-y: auto;
    padding: 12px 8px;
}

.perm-tree-container::-webkit-scrollbar {
    width: 6px;
}
.perm-tree-container::-webkit-scrollbar-thumb {
    background: #c0c4cc;
    border-radius: 3px;
}
.system-tip {
  color: #e6a23c;
  font-weight: 600;
}
</style>
