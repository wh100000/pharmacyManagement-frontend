import request from '@/utils/request'

// 权限实体（树形节点）
export interface Permission {
  id: number
  parentId: number
  name: string
  code: string
  type?: string // 菜单 / 按钮 等
  children?: Permission[]
}

// 分配权限参数（权限ID集合）
export interface AssignPermissionParams {
  permissionIds: number[]
}

// 获取所有权限（树形） GET /api/permission/treetree
export function getPermissionTree(): Promise<Permission[]> {
  return request.get('/permission/tree') as unknown as Promise<Permission[]>
}

// 查询角色已有权限 GET /api/role-permission/role/{roleId}
export function getRolePermissions(roleId: number): Promise<number[]> {
  return request.get(`/role-permission/role/${roleId}`) as unknown as Promise<number[]>
}

// 分配权限 POST /api/role-permission/role/{roleId}
export const assignRolePermissions = (roleId: number, permissionIds: number[]) => {
    return request.post(`/role-permission/role/${roleId}`, permissionIds)
}
