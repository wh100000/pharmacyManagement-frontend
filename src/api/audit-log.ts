import request from '@/utils/request'

export interface AuditLogItem {
  id: number
  userId?: number
  username: string
  realName: string
  pharmacyId?: number
  actionType: string
  module: string
  targetType?: string
  targetId?: number
  targetName?: string
  operationDesc: string
  requestIp: string
  requestUrl: string
  requestMethod: string
  requestParams?: string
  result: string       // SUCCESS / FAIL
  errorMsg?: string
  durationMs?: number
  createTime: string
}

export interface AuditLogQuery {
  pageNum: number
  pageSize: number
  keyword?: string
  actionType?: string
  module?: string
  username?: string
  pharmacyId?: number
  startTime?: string
  endTime?: string
}

export function getAuditLogPage(params: AuditLogQuery) {
  return request.get('/audit-log/page', { params }) as unknown as Promise<{
    records: AuditLogItem[]
    total: number
  }>
}