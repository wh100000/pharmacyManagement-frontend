import request from '@/utils/request'

// 分页结果
export interface PageResult<T> {
  records: T[]
  total: number
  current?: number
  size?: number
}

// 角色实体
export interface Role {
  id: number
  roleCode: string
  roleName: string
  description?: string
  isSystem?: number
  status?: number
  createTime?: string
  updateTime?: string
}

// 分页查询参数
export interface RoleQuery {
  pageNum: number
  pageSize: number
  keyword?: string
  status?: number
}

// 新增/编辑表单
export interface RoleForm {
  id?: number
  roleCode: string
  roleName: string
  description: string
}

// 角色下拉选项
export interface RoleOption {
  id: number
  roleName: string
  roleCode: string
}

// 分页查询角色
export function getRolePage(params: RoleQuery): Promise<PageResult<Role>> {
  return request.get('/role/page', { params }) as unknown as Promise<PageResult<Role>>
}

// 获取所有角色（下拉）
export function getRoleList(): Promise<RoleOption[]> {
  return request.get('/role/list') as unknown as Promise<RoleOption[]>
}

// 新增角色
export function createRole(data: RoleForm): Promise<Role> {
  return request.post('/role', data) as unknown as Promise<Role>
}

// 编辑角色
export function updateRole(id: number, data: RoleForm): Promise<Role> {
  return request.put(`/role/${id}`, data) as unknown as Promise<Role>
}

// 删除角色
export function deleteRole(id: number): Promise<void> {
  return request.delete(`/role/${id}`) as unknown as Promise<void>
}

// 删除引用统计
export interface RoleReferences {
  orgRoleCount: number          // ← 改
  rolePermissionCount: number
  isSystem: boolean
}

export function getRoleReferences(id: number) {
  return request.get(`/role/${id}/references`)
}