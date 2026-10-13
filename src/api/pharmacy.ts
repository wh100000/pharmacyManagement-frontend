import request from '@/utils/request'

// 分页结果（与后端 MyBatis-Plus Page 结构约定一致）
export interface PageResult<T> {
  records: T[]
  total: number
  current?: number
  size?: number
}

// 药房状态
export const PharmacyStatus = {
  /** 禁用 */
  DISABLED: 0,
  /** 正常 */
  NORMAL: 1
} as const




// 药房下拉选项
export interface PharmacyOption {
  id: number
  name: string
}
// 药房实体
export interface Pharmacy {
  id: number
  name: string
  code: string
  regionCode: string
    regionPath?: string[]    // ← 省/市/区 code 数组，用于级联回显
  regionFullName?: string  // ← 如 "海南省/海口市/秀英区"，用于展示
  address: string
  contactPhone: string
  status: number
  createTime?: string
}

// 分页查询参数
export interface PharmacyQuery {
  pageNum: number
  pageSize: number
  keyword?: string
  status?: number
  regionCode?: string
}

// 新增/编辑表单
export interface PharmacyForm {
  id?: number
  name: string
  regionCode: string
  address: string
  contactPhone: string
}

// 获取全部药房（下拉选项用） GET /api/pharmacy/list
export function getPharmacyList(): Promise<PharmacyOption[]> {
  return request.get('/pharmacy/list') as unknown as Promise<PharmacyOption[]>
}

// 分页查询药房 GET /api/pharmacy/page
export function getPharmacyPage(params: PharmacyQuery): Promise<PageResult<Pharmacy>> {
  return request.get('/pharmacy/page', { params }) as unknown as Promise<PageResult<Pharmacy>>
}

// 新增药房 POST /api/pharmacy
export function createPharmacy(data: PharmacyForm): Promise<Pharmacy> {
  return request.post('/pharmacy', data) as unknown as Promise<Pharmacy>
}

// 编辑药房 PUT /api/pharmacy/{id}
export function updatePharmacy(id: number, data: PharmacyForm): Promise<Pharmacy> {
  return request.put(`/pharmacy/${id}`, data) as unknown as Promise<Pharmacy>
}

// 查关联统计
export interface PharmacyReferences {
  orgRoleCount: number 
  drugStockCount: number
  deviceCount: number
  prescriptionCount: number
}

export function getPharmacyReferences(id: number): Promise<PharmacyReferences> {
  return request.get(`/pharmacy/${id}/references`)
}

// 普通删除（有引用会报错）
export function deletePharmacy(id: number): Promise<void> {
  return request.delete(`/pharmacy/${id}`)
}

// 级联删除（超管）
export function cascadeDeletePharmacy(id: number): Promise<void> {
  return request.delete(`/pharmacy/${id}/cascade`)
}


// 启用药房 POST /api/pharmacy/{id}/enable
export function enablePharmacy(id: number): Promise<Pharmacy> {
  return request.post(`/pharmacy/${id}/enable`) as unknown as Promise<Pharmacy>
}

// 禁用药房 POST /api/pharmacy/{id}/disable
export function disablePharmacy(id: number): Promise<Pharmacy> {
  return request.post(`/pharmacy/${id}/disable`) as unknown as Promise<Pharmacy>
}
