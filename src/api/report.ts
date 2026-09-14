import request from '@/utils/request'

// 维护人员绩效统计实体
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

// 绩效统计查询参数 GET /api/report/maintainer-performance
export interface MaintainerPerformanceQuery {
  /** 药房ID（可选） */
  pharmacyId?: number
  /** 开始日期 YYYY-MM-DD（可选） */
  startDate?: string
  /** 结束日期 YYYY-MM-DD（可选） */
  endDate?: string
}

// 查询维护人员绩效统计 GET /api/report/maintainer-performance
export function getMaintainerPerformance(
  params: MaintainerPerformanceQuery
): Promise<MaintainerPerformance[]> {
  return request.get('/report/maintainer-performance', {
    params
  }) as unknown as Promise<MaintainerPerformance[]>
}
