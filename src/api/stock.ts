import request from '@/utils/request'

// ===== 分页结果 =====
export interface PageResult<T> {
  records: T[]
  total: number
  current?: number
  size?: number
}

// ===== 库存（按批号） =====
export interface Stock {
  id: number
  drugId: number
  drugCode: string
  drugName: string
  spec: string
  unit: string
  pharmacyId: number
  pharmacyName: string
  batchNo: string
  productionDate: string
  expiryDate: string
  quantity: number
  lockedQuantity: number
  availableQuantity: number
  minStockThreshold: number
  lastUpdated: string
}

export interface StockQuery {
  pageNum: number
  pageSize: number
  keyword?: string
  pharmacyId?: number
  lowStock?: boolean
  showZero?: boolean
}

// ===== 库存日志 =====
export interface StockLog {
  id: number
  stockId: number
  batchNo: string
  expiryDate: string
  changeType: string
  changeQuantity: number
  beforeQuantity: number
  afterQuantity: number
  relatedOrderNo: string
  prescriptionId: number
  operatorId: number
  operatorName?: string
  remark: string
  createTime: string
}

export interface StockLogQuery {
  stockId?: number
  changeType?: string
  pageNum: number
  pageSize: number
}

// ===== 请求 DTO =====
export interface StockInParams {
  drugId: number
  pharmacyId: number
  batchNo: string
  productionDate?: string
  expiryDate: string
  quantity: number
  orderNo: string
  remark?: string
}

export interface StockOutParams {
  drugId: number
  pharmacyId: number
  quantity: number
  prescriptionNo: string
  remark?: string
}

export interface StockAdjustParams {
  drugId: number
  pharmacyId: number
  batchNo: string
  newQuantity: number
   productionDate?: string      
  expiryDate?: string      
  newExpiryDate?: string      
  remark?: string
}

// ===== 接口 =====
export function getStockPage(params: StockQuery): Promise<PageResult<Stock>> {
  return request.get('/stock/page', { params }) as unknown as Promise<PageResult<Stock>>
}

export function getStockLog(params: StockLogQuery): Promise<PageResult<StockLog>> {
  return request.get('/stock/log', { params }) as unknown as Promise<PageResult<StockLog>>
}

export function stockIn(data: StockInParams): Promise<void> {
  return request.post('/stock/in', data) as unknown as Promise<void>
}

export function stockOut(data: StockOutParams): Promise<void> {
  return request.post('/stock/out', data) as unknown as Promise<void>
}

export function stockAdjust(data: StockAdjustParams): Promise<void> {
  return request.post('/stock/adjust', data) as unknown as Promise<void>
}

export function correctStockExpiry(data: {
  stockId: number
  newExpiryDate: string
  remark?: string
}): Promise<void> {
  return request.post('/stock/correct-expiry', data) as unknown as Promise<void>
}