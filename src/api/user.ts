import request from '@/utils/request'

// 分页结果（与后端 MyBatis-Plus Page 结构约定一致）
export interface PageResult<T> {
  records: T[]
  total: number
  current?: number
  size?: number
}

// 用户状态
export const UserStatus = {
  /** 禁用 */
  DISABLED: 0,
  /** 正常 */
  NORMAL: 1
} as const

// // 角色选项（静态，与菜单角色权限保持一致）
// export const roleOptions = [
//   { label: '管理员', value: 'admin' },
//   { label: '药师', value: 'pharmacist' },
//   { label: '医生', value: 'doctor' }
// ]

// 用户实体
export interface User {
    id: number
    username: string
    realName: string
    phone: string
    email?: string
    roleType: string          // 主角色（快速显示）
    roleIds: number[]         // 角色ID列表（多角色）
    roleNames: string[]       // 角色名称列表（展示用）
    pharmacyId?: number
    pharmacyName?: string
    regionCode?: string
    status: number
    createTime?: string
}

// 分页查询参数
export interface UserQuery {
  pageNum: number
  pageSize: number
  username?: string
  realName?: string
  roleType?: string
}

// 新增/编辑表单
export interface UserForm {
  id?: number
  username: string
  password: string
  realName: string
  phone: string
  email: string
  roleType: string
  pharmacyId: number | undefined
  region: string
  regionCode: string
}

// 重置密码结果
export interface ResetPasswordResult {
  password: string
}

// 分页查询用户 GET /api/user/page
export function getUserPage(params: UserQuery): Promise<PageResult<User>> {
  return request.get('/user/page', { params }) as unknown as Promise<PageResult<User>>
}

// 新增用户 POST /api/user
export function createUser(data: UserForm): Promise<User> {
  return request.post('/user', data) as unknown as Promise<User>
}

// 编辑用户 PUT /api/user/{id}
export function updateUser(id: number, data: UserForm): Promise<User> {
  return request.put(`/user/${id}`, data) as unknown as Promise<User>
}

// 删除用户 DELETE /api/user/{id}
export function deleteUser(id: number): Promise<void> {
  return request.delete(`/user/${id}`) as unknown as Promise<void>
}

// 启用/禁用切换 POST /api/user/{id}/toggle-status
export function toggleUserStatus(id: number): Promise<User> {
  return request.post(`/user/${id}/toggle-status`) as unknown as Promise<User>
}

// 重置密码 POST /api/user/{id}/reset-password
export function resetUserPassword(id: number): Promise<ResetPasswordResult> {
  return request.post(`/user/${id}/reset-password`) as unknown as Promise<ResetPasswordResult>
}
