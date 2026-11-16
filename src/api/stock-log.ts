import request from '@/utils/request'
import type { PageResult } from './types'

// ===== 库存日志 =====
export interface StockLog {
  id: number
  stockId?: number
  pharmacyId?: number
  pharmacyName?: string
  drugId?: number
  drugName?: string
  drugCode?: string
  batchNo?: string
  expiryDate?: string
  changeType: string
  changeQuantity: number
  beforeQuantity?: number
  afterQuantity?: number
  relatedOrderNo?: string
  operatorName?: string
  remark?: string
  createTime: string
  status?: number       // 1成功 0失败
  errorMsg?: string
}

export interface StockLogQuery {
  pageNum: number
  pageSize: number
  keyword?: string
  pharmacyId?: number
  changeType?: string
  status?: number
  startTime?: string
  endTime?: string
}

// ===== 接口 =====
export function getStockLogPage(params: StockLogQuery) {
  return request.get<PageResult<StockLog>>('/stock/log/page', { params })
}