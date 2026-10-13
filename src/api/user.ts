import request from '@/utils/request'
import type { OrgRoleItem } from '@/api/auth'

// 分页结果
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

// 用户实体
export interface User {
  id: number
  username: string
  realName: string
  phone: string
  email?: string
  orgRoles: OrgRoleItem[]     // ← 新
  roleNames: string[]         // ← 列表展示
  status: number
  createTime?: string
  lastLoginTime?: string
}

// 分页查询参数
export interface UserQuery {
  pageNum: number
  pageSize: number
  keyword?: string
  status?: number
}

// 新增/编辑表单
export interface UserForm {
  id?: number
  username: string
  password?: string
  realName: string
  phone: string
  email?: string
  status?: number
  orgRoles: OrgRoleItem[]     // ← 新
}


export interface UserReferences {
  orgRoleCount: number
  deviceMaintainerCount: number
}

export function getUserReferences(id: number) {
  return request.get(`/user/${id}/references`)
}

// 重置密码结果
export interface ResetPasswordResult {
  password: string
}

export interface LoginLogItem {
  id: number
  ip: string
  userAgent: string
  status: number        // 1-成功 0-失败
  message?: string
  loginTime: string
}

export function getMyLoginLog(params: { pageNum: number; pageSize: number }) {
  return request.get('/user/me/login-log', { params }) as unknown as Promise<{
    records: LoginLogItem[]
    total: number
  }>
}

export function changeMyPassword(data: {
  oldPassword: string
  newPassword: string
  confirmPassword: string
}) {
  return request.put('/user/me/password', data)
}

// 分页查询用户
export function getUserPage(params: UserQuery): Promise<PageResult<User>> {
  return request.get('/user/page', { params }) as unknown as Promise<PageResult<User>>
}

// 新增用户
export function createUser(data: UserForm): Promise<User> {
  return request.post('/user', data) as unknown as Promise<User>
}

// 编辑用户
export function updateUser(id: number, data: UserForm): Promise<User> {
  return request.put(`/user/${id}`, data) as unknown as Promise<User>
}

// 删除用户
export function deleteUser(id: number): Promise<void> {
  return request.delete(`/user/${id}`) as unknown as Promise<void>
}

// 启用/禁用切换
export function toggleUserStatus(id: number): Promise<User> {
  return request.post(`/user/${id}/toggle-status`) as unknown as Promise<User>
}

// 重置密码
export function resetUserPassword(id: number): Promise<ResetPasswordResult> {
  return request.post(`/user/${id}/reset-password`) as unknown as Promise<ResetPasswordResult>
}
// 获取当前用户信息
export function getCurrentUser(): Promise<User> {
  return request.get('/user/current') as unknown as Promise<User>
}

// 修改自己的资料
export function updateMyProfile(data: {
  realName?: string
  phone?: string
  email?: string
}): Promise<void> {
  return request.put('/user/me/profile', data) as unknown as Promise<void>
}