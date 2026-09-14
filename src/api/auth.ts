// api/auth.ts
import request from '@/utils/request'

export interface LoginParams {
    username: string
    password: string
}

// ========== 适配后端实际返回结构 ==========
export interface LoginData {
    token: string
    userId: number
    username: string
    realName: string
    roleType: string
    permissions: string[]
    pharmacyId?: number
     roles?: string[] 
}

// 登录接口
export function login(data: LoginParams) : Promise<LoginData> {
    return request.post('/auth/login', data)  as unknown as Promise<LoginData>
}

export function getUserInfo() {
    return request.get('/auth/info')
}

export function logout() {
    return request.post('/auth/logout')
}