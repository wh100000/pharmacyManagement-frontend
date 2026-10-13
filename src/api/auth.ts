import request from '@/utils/request'

// ========== 通用：组织角色 ==========
export interface OrgRoleItem {
  orgType: string      // PHARMACY / REGION
  orgId: string        // 药房ID 或 区域编码
  roleId: number
}

// ========== 登录 ==========
export interface LoginParams {
  username: string
  password: string
}

export interface LoginData {
  token: string
  userId: number
  username: string
  realName: string
  permissions: string[]
  orgRoles: OrgRoleItem[]
}

export function login(data: LoginParams) {
  return request.post<LoginData>('/auth/login', data)
}

// ========== 当前用户信息 ==========
export interface UserInfo {
  userId: number
  username: string
  realName?: string
  permissions: string[]
  orgRoles: OrgRoleItem[]
}

export function getUserInfo() {
  return request.get<UserInfo>('/auth/info')
}

// ========== 登出 ==========
export function logout() {
  return request.post<void>('/auth/logout')
}