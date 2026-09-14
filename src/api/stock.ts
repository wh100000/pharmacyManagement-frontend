import request from '@/utils/request'

// 分页结果（与后端 MyBatis-Plus Page 结构约定一致）
export interface PageResult<T> {
  records: T[]
  total: number
  current?: number
  size?: number
}

// 库存变更类型
export const StockChangeType = {
  /** 采购入库 */
  PURCHASE_IN: 'PURCHASE_IN',
  /** 处方出库 */
  PRESCRIPTION_OUT: 'PRESCRIPTION_OUT',
  /** 盘点调整 */
  ADJUST: 'ADJUST'
} as const

// 库存实体
export interface Stock {
  id: number
  drugId: number
  drugCode: string
  drugName: string
  spec: string
  unit: string
  pharmacyId: number
  pharmacyName: string
  quantity: number // 当前库存
  alertLine: number // 库存预警线
  updateTime: string // 最后更新时间
}

// 分页查询参数
export interface StockQuery {
  pageNum: number
  pageSize: number
  drugName?: string
  pharmacyId?: number
  lowStock?: boolean
}

// 库存日志
export interface StockLog {
  id: number
  stockId?: number
  drugId: number
  drugName: string
  pharmacyId: number
  pharmacyName: string
  changeType: string
  beforeQuantity: number
  afterQuantity: number
  quantity?: number
  operator: string
  orderNo?: string
  remark?: string
  createTime: string
}

// 日志查询参数
export interface StockLogQuery {
  drugId: number
  pharmacyId: number
  pageNum: number
  pageSize: number
}

// 采购入库参数 POST /api/stock/in
export interface StockInParams {
  drugId: number
  pharmacyId: number
  quantity: number
  purchaseOrderNo: string
}

// 处方出库参数 POST /api/stock/out
export interface StockOutParams {
  drugId: number
  pharmacyId: number
  quantity: number
  prescriptionNo: string
}

// 库存调整参数 POST /api/stock/adjust
export interface StockAdjustParams {
  drugId: number
  pharmacyId: number
  newQuantity: number
}

// 分页查询库存 GET /api/stock/page
export function getStockPage(params: StockQuery): Promise<PageResult<Stock>> {
  return request.get('/stock/page', { params }) as unknown as Promise<PageResult<Stock>>
}

// 查询库存日志 GET /api/stock/log
export function getStockLog(params: StockLogQuery): Promise<PageResult<StockLog>> {
  return request.get('/stock/log', { params }) as unknown as Promise<PageResult<StockLog>>
}

// 采购入库 POST /api/stock/in
export function stockIn(data: StockInParams): Promise<void> {
  return request.post('/stock/in', data) as unknown as Promise<void>
}

// 处方出库 POST /api/stock/out
export function stockOut(data: StockOutParams): Promise<void> {
  return request.post('/stock/out', data) as unknown as Promise<void>
}

// 库存调整 POST /api/stock/adjust
export function stockAdjust(data: StockAdjustParams): Promise<void> {
  return request.post('/stock/adjust', data) as unknown as Promise<void>
}
