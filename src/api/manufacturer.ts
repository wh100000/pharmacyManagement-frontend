import request from '@/utils/request'

// ===== 类型定义 =====
export interface Manufacturer {
  id: number
  manufacturerName: string
  manufacturerCode: string
  type: string
  contactPerson?: string
  contactPhone?: string
  email?: string
  address?: string
  website?: string
  remark?: string
  status: number
  createTime?: string
  updateTime?: string
}

export interface ManufacturerQuery {
  pageNum: number
  pageSize: number
  keyword?: string
  type?: string
  status?: number
}

export interface ManufacturerForm {
  id?: number
  manufacturerName: string
  manufacturerCode: string
  type: string
  contactPerson?: string
  contactPhone?: string
  email?: string
  address?: string
  website?: string
  remark?: string
  status: number
}

export interface ManufacturerOption {
  id: number
  manufacturerName: string
}

export interface ManufacturerReferences {
  drugCount: number
  deviceModelCount: number
}

// ===== 企业类型枚举 =====
export const ManufacturerType = {
  DRUG: 'drug',
  DEVICE: 'device',
  COMPONENT: 'component'
} as const

export const manufacturerTypeOptions = [
  { label: '设备厂商', value: ManufacturerType.DEVICE },
  { label: '药品厂商', value: ManufacturerType.DRUG },
  { label: '组件厂商', value: ManufacturerType.COMPONENT }
]

export const manufacturerTypeTagMap: Record<string, '' | 'success' | 'warning' | 'info'> = {
  [ManufacturerType.DEVICE]: '',
  [ManufacturerType.DRUG]: 'success',
  [ManufacturerType.COMPONENT]: 'warning'
}

// ===== 接口 =====

/** 分页查询 */
export function getManufacturerPage(params: ManufacturerQuery) {
  return request.get<{ records: Manufacturer[]; total: number }>('/manufacturer/page', { params })
}

/** 厂商下拉选项（不分页） */
export function getManufacturerList(type?: string) {
  return request.get<ManufacturerOption[]>('/manufacturer/list', { params: { type } })
}

/** 详情 */
export function getManufacturerDetail(id: number) {
  return request.get<Manufacturer>(`/manufacturer/${id}`)
}

/** 新增 */
export function createManufacturer(data: ManufacturerForm) {
  return request.post<void>('/manufacturer', data)
}

/** 编辑 */
export function updateManufacturer(id: number, data: ManufacturerForm) {
  return request.put<void>(`/manufacturer/${id}`, data)
}

/** 引用检查 */
export function getManufacturerReferences(id: number) {
  return request.get<ManufacturerReferences>(`/manufacturer/${id}/references`)
}

/** 删除 */
export function deleteManufacturer(id: number) {
  return request.delete<void>(`/manufacturer/${id}`)
}

/** 启用/禁用 */
export function toggleManufacturerStatus(id: number, status: number) {
  return request.put<void>(`/manufacturer/${id}/status`, null, { params: { status } })
}

/** 导入厂商 */
export function importManufacturer(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post<void>('/manufacturer/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}

/** 下载模板 */
export function downloadManufacturerTemplate() {
  return request.get<Blob>('/manufacturer/template', { responseType: 'blob' })
}