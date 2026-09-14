import request from '@/utils/request'

// 分页结果（与后端 MyBatis-Plus Page 结构约定一致）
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
  createTime?: string
}

// 分页查询参数
export interface RoleQuery {
  pageNum: number
  pageSize: number
  roleName?: string
  roleCode?: string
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
/**
 * 获取所有角色列表（下拉选择用）
 */
export const getAllRoles = () => {
    return request.get('/role/list')
}
// 分页查询角色 GET /api/role/page
export function getRolePage(params: RoleQuery): Promise<PageResult<Role>> {
  return request.get('/role/page', { params }) as unknown as Promise<PageResult<Role>>
}

// 获取所有角色 GET /api/role/list
export function getRoleList(): Promise<RoleOption[]> {
  return request.get('/role/list') as unknown as Promise<RoleOption[]>
}

// 新增角色 POST /api/role
export function createRole(data: RoleForm): Promise<Role> {
  return request.post('/role', data) as unknown as Promise<Role>
}

// 编辑角色 PUT /api/role/{id}
export function updateRole(id: number, data: RoleForm): Promise<Role> {
  return request.put(`/role/${id}`, data) as unknown as Promise<Role>
}

// 删除角色 DELETE /api/role/{id}
export function deleteRole(id: number): Promise<void> {
  return request.delete(`/role/${id}`) as unknown as Promise<void>
}
