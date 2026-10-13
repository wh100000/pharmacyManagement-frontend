import request from '@/utils/request'

// ===== 维护人员绩效统计 =====
export interface MaintainerPerformance {
  /** 维护人员ID */
  id?: number
  /** 姓名 */
  name: string
  /** 接单量 */
  orderCount: number
  /** 故障数 */
  faultCount: number
  /** 已完成数 */
  completedCount: number
  /** 完成率（百分比，0-100） */
  completionRate: number
  /** 平均响应时间（分钟） */
  avgResponseTime: number
  /** 评分（1-5） */
  rating: number
}

/** 绩效统计查询参数 */
export interface MaintainerPerformanceQuery {
  /** 药房ID（可选） */
  pharmacyId?: number
  /** 开始时间 yyyy-MM-dd HH:mm:ss（可选） */
  startTime?: string
  /** 结束时间 yyyy-MM-dd HH:mm:ss（可选） */
  endTime?: string
}

/** 查询维护人员绩效统计 */
export function getMaintainerPerformance(
  params: MaintainerPerformanceQuery
): Promise<MaintainerPerformance[]> {
  return request.get('/report/maintainer-performance', {
    params,
  }) as unknown as Promise<MaintainerPerformance[]>
}

// ===== 出入库汇总 =====
export interface StockSummary {
  drugId: number
  drugCode: string
  drugName: string
  manufacturerName?: string
  spec?: string
  equivalent?: number
  unit?: string
  batchNo?: string
  expiryDate?: string
  inCount: number
  outCount: number
  balance: number
  inWeight?: number
  outWeight?: number
  balanceWeight?: number
}

/** 出入库汇总查询参数 */
export interface StockSummaryQuery {
  groupBy?: 'drug' | 'batch'
  /** 开始时间 yyyy-MM-dd HH:mm:ss（可选） */
  startTime?: string
  /** 结束时间 yyyy-MM-dd HH:mm:ss（可选） */
  endTime?: string
  /** 药房ID（可选） */
  pharmacyId?: number
}

/** 查询出入库汇总 */
export function getStockSummary(
  params?: StockSummaryQuery
): Promise<StockSummary[]> {
  return request.get('/report/stock-summary', {
    params,
  }) as unknown as Promise<StockSummary[]>
}