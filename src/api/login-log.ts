import request from '@/utils/request'

export interface LoginLogItem {
  id: number
  userId?: number
  username: string
  ip: string
  userAgent: string
  status: number       // 1-成功 0-失败
  message?: string
  loginTime: string
}

export interface LoginLogQuery {
  pageNum: number
  pageSize: number
  username?: string
  status?: number
  startTime?: string
  endTime?: string
}

export function getLoginLogPage(params: LoginLogQuery) {
  return request.get('/login-log/page', { params }) as unknown as Promise<{
    records: LoginLogItem[]
    total: number
  }>
}