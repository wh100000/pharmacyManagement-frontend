import request from '@/utils/request'

// ===== 分页结果 =====
export interface PageResult<T> {
  records: T[]
  total: number
  current?: number
  size?: number
}

// ===== API Key =====
export interface ApiKey {
  id: number
  apiKey: string
  appName: string
  contactPerson?: string
  contactPhone?: string
  status: number
  expireTime?: string
  ipWhitelist?: string
  rateLimit?: number
  permissions?: string
  remark?: string
  createTime?: string
  updateTime?: string
   pharmacyId?: number
  pharmacyName?: string
}

export interface ApiKeyQuery {
  pageNum: number
  pageSize: number
  keyword?: string
  status?: number
}

export interface ApiKeyForm {
  appName: string
  contactPerson?: string
  contactPhone?: string
  ipWhitelist?: string
  rateLimit?: number
  expireTime?: string
  remark?: string
  permissions?: string[]
  pharmacyId?: number
}

// ===== 接口 =====
export function getApiKeyPage(params: ApiKeyQuery): Promise<PageResult<ApiKey>> {
  return request.get('/api-key/page', { params }) as unknown as Promise<PageResult<ApiKey>>
}

export function generateApiKey(data: ApiKeyForm): Promise<ApiKey> {
  return request.post('/api-key/generate', data) as unknown as Promise<ApiKey>
}

export function updateApiKeyStatus(id: number, status: number): Promise<void> {
  return request.put(`/api-key/${id}/status`, null, { params: { status } }) as unknown as Promise<void>
}

export function updateApiKeyConfig(id: number, data: {
  pharmacyId?: number
  ipWhitelist?: string
  rateLimit?: number
  expireTime?: string
  permissions?: string[]
}): Promise<void> {
  return request.put(`/api-key/${id}/config`, data) as unknown as Promise<void>
}

export function deleteApiKey(id: number): Promise<void> {
  return request.delete(`/api-key/${id}`) as unknown as Promise<void>
}

export function exportApiKeyDoc(id: number): Promise<Blob> {
  return request.get(`/api-key/${id}/doc`, { responseType: 'blob' })
    .then((res: any) => res.data) as unknown as Promise<Blob>
}