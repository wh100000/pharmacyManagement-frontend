import request from '@/utils/request'

// 分页结果（与后端 MyBatis-Plus Page 结构约定一致）
export interface PageResult<T> {
  records: T[]
  total: number
  current?: number
  size?: number
}

// 药品分类（静态选项，按需扩展）
export const drugCategoryOptions = [
  { label: '中药颗粒', value: '中药颗粒' },
  // { label: '中成药', value: '中成药' },
  // { label: '化学药', value: '化学药' },
  { label: '中药材', value: '中药材' },
  // { label: '生物制品', value: '生物制品' },
  // { label: '医疗器械', value: '医疗器械' },
  // { label: '保健品', value: '保健品' },
  { label: '其他', value: '其他' }
]

// 厂商下拉选项
export interface ManufacturerOption {
  id: number
  name: string
}

// 药品实体
export interface Drug {
  id: number
  drugCode: string
  drugName: string
  category: string
  manufacturerId?: number
  manufacturerName?: string
  spec: string
  unit: string
  efficacy?: string
  unitPrice: number
  alertLine: number
  createTime?: string
  updateTime?: string
}

// 分页查询参数
export interface DrugQuery {
  pageNum: number
  pageSize: number
  drugName?: string
  category?: string
}

// 新增/编辑表单
export interface DrugForm {
  id?: number
  drugCode: string
  drugName: string
  category: string
  manufacturerId: number | undefined
  spec: string
  unit: string
  efficacy: string
  unitPrice: number | undefined
  alertLine: number | undefined
}

// 分页查询药品 GET /api/drug/page
export function getDrugPage(params: DrugQuery): Promise<PageResult<Drug>> {
  return request.get('/drug/page', { params }) as unknown as Promise<PageResult<Drug>>
}

// 新增药品 POST /api/drug
export function createDrug(data: DrugForm): Promise<Drug> {
  return request.post('/drug', data) as unknown as Promise<Drug>
}

// 编辑药品 PUT /api/drug/{id}
export function updateDrug(id: number, data: DrugForm): Promise<Drug> {
  return request.put(`/drug/${id}`, data) as unknown as Promise<Drug>
}

// 删除药品 DELETE /api/drug/{id}
export function deleteDrug(id: number): Promise<void> {
  return request.delete(`/drug/${id}`) as unknown as Promise<void>
}

// 厂商下拉 GET /api/drug/manufacturer/list
export function getManufacturerList(): Promise<ManufacturerOption[]> {
  return request.get('/drug/manufacturer/list') as unknown as Promise<ManufacturerOption[]>
}
export const searchDrugs = (keyword: string): Promise<Drug[]> => {
    return request.get('/drug/search', { params: { keyword } })
}
// 药品下拉选项
export interface DrugOption {
  id: number
  name: string
}

// 药品下拉 GET /api/drug/list
export function getDrugList(): Promise<DrugOption[]> {
  return request.get('/drug/list') as unknown as Promise<DrugOption[]>
}

// 导入药品
export const importDrug = (data: FormData) => {
    return request.post('/drug/import', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
    })
}

// 导出药品
export const exportDrug = () => {
    return request.get('/drug/export', { responseType: 'blob' })
}
