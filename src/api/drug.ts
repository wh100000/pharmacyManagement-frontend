import request from '@/utils/request'

// ===== 分页结果 =====
export interface PageResult<T> {
  records: T[]
  total: number
  current?: number
  size?: number
}

// ===== 药品分类选项 =====
export const drugCategoryOptions = [
  { label: '中药配方颗粒', value: '中药配方颗粒' },
  // { label: '中药材', value: '中药材' },
  // { label: '中成药', value: '中成药' },
  // { label: '化学药', value: '化学药' },
  // { label: '生物制品', value: '生物制品' },
  // { label: '医疗器械', value: '医疗器械' },
  // { label: '保健品', value: '保健品' },
  // { label: '其他', value: '其他' }
]

// ===== 剂型选项 =====
export const drugFormOptions = [
  { label: '饮片', value: 'decoction_piece' },
  { label: '颗粒', value: 'granule' },
  { label: '片剂', value: 'tablet' },
  { label: '胶囊', value: 'capsule' },
  { label: '注射液', value: 'injection' },
  { label: '其他', value: 'other' }
]

// ===== 储存条件选项 =====
export const storageConditionOptions = [
  { label: '常温', value: 'normal' },
  { label: '阴凉', value: 'cool' },
  { label: '冷藏', value: 'cold' }
]

// ===== 药品实体 =====
export interface Drug {
  id: number
  drugCode: string
  drugName: string
  pinyinFull?: string
  pinyinShort?: string
  latinName?: string
  category: string
  drugForm?: string
  manufacturerId?: number
  manufacturerDrugCode?: string   // 厂商药品码（大包装码唯一）
  manufacturerName?: string
  spec: string
  unit: string
  equivalent?: number
  efficacy?: string
  price: number
  minStockThreshold: number
  batchManaged?: number
  shelfLifeMonths?: number
  storageCondition?: string
  isPrescription?: number
  status?: number
  baseUnit?: string               // ★ 基础单位
  packUnit?: string               // ★ 包装单位
  packCount?: number              // ★ 包装数量
  createTime?: string
  updateTime?: string
}

// ===== 分页查询参数 =====
export interface DrugQuery {
  pageNum: number
  pageSize: number
  keyword?: string
  category?: string
  drugForm?: string
  manufacturerId?: number
  status?: number
}

// ===== 新增/编辑表单 =====
export interface DrugForm {
  id?: number
  drugCode: string
  drugName: string
  pinyinFull?: string
  pinyinShort?: string
  latinName?: string
  category: string
  drugForm?: string
  manufacturerId?: number
  manufacturerDrugCode?: string   // 厂商药品码（大包装码唯一）
  spec: string
  unit: string
  equivalent?: number
  efficacy?: string
  price?: number
  minStockThreshold?: number
  batchManaged?: number
  shelfLifeMonths?: number
  storageCondition?: string
  isPrescription?: number
  status?: number
  baseUnit?: string               // ★ 基础单位
  packUnit?: string               // ★ 包装单位
  packCount?: number              // ★ 包装数量
}

// ===== 药品下拉选项 =====
export interface DrugOption {
  id: number
  drugName: string
  shelfLifeMonths?: number
}

// ===== 接口 =====
export function getDrugPage(params: DrugQuery) {
  return request.get<PageResult<Drug>>('/drug/page', { params })
}

export function createDrug(data: DrugForm) {
  return request.post<Drug>('/drug', data)
}

export function updateDrug(id: number, data: DrugForm) {
  return request.put<Drug>(`/drug/${id}`, data)
}

export function updateDrugStatus(id: number, status: number) {
  return request.put<void>(`/drug/${id}/status`, null, { params: { status } })
}

export function searchDrugs(keyword: string, status?: number, pharmacyId?: number) {
  return request.get<Drug[]>('/drug/search', {
    params: { keyword, status, pharmacyId }
  })
}

export function getDrugList() {
  return request.get<DrugOption[]>('/drug/list')
}

export const importDrug = (data: FormData) => {
  return request.post<void>('/drug/import', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}

export const exportDrug = () => {
  return request.get<Blob>('/drug/export', { responseType: 'blob' })
}

// 查关联统计
export interface DrugReferences {
  drugStockCount: number
  prescriptionDetailCount: number
}

export function getDrugReferences(id: number) {
  return request.get<DrugReferences>(`/drug/${id}/references`)
}

// 普通删除（有引用会报错）
export function deleteDrug(id: number) {
  return request.delete<void>(`/drug/${id}`)
}

// 级联删除（超管）
export function cascadeDeleteDrug(id: number) {
  return request.delete<void>(`/drug/${id}/cascade`)
}