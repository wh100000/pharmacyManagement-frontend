import request from '@/utils/request'

// KPI 指标
export interface DashboardKpi {
  totalDevices: number
  onlineRate: number // 在线率（百分比数值，如 98.5）
  faultDevices: number
  todayPrescriptions: number
  totalPrescriptions: number
  avgRepairTime: number // 平均修复时间（小时）
}

// 通用 name/value 分布项
export interface DistributionItem {
  name: string
  value: number
}

// 趋势数据（折线图 + 柱状图 + 饼图共用一个接口）
export interface DashboardTrend {
  dates: string[] // 近7天日期
  deviceTrend: number[] // 设备趋势
  prescriptionTrend: number[] // 处方趋势
  pharmacyDistribution: DistributionItem[] // 各药房设备分布（柱状图）
  statusDistribution: DistributionItem[] // 设备状态分布（饼图）
}

// 故障排行项
export interface FaultRankItem {
  pharmacyName: string
  faultRate: number // 故障率（百分比）
  faultCount: number
  totalCount: number
}

// 告警类型
export type AlertType = 'device' | 'stock'
// 告警级别
export type AlertLevel = 'info' | 'warning' | 'danger'

// 告警项
export interface AlertItem {
  id: number
  type: AlertType
  level: AlertLevel
  title: string
  content?: string
  time: string
}

// KPI GET /api/dashboard/admin/kpi
export function getKpi(): Promise<DashboardKpi> {
  return request.get('/dashboard/admin/kpi') as unknown as Promise<DashboardKpi>
}

// 趋势 GET /api/dashboard/admin/trend
export function getTrend(): Promise<DashboardTrend> {
  return request.get('/dashboard/admin/trend') as unknown as Promise<DashboardTrend>
}

// 故障 TOP10 GET /api/dashboard/admin/fault-top10
export function getFaultTop10(): Promise<FaultRankItem[]> {
  return request.get('/dashboard/admin/fault-top10') as unknown as Promise<FaultRankItem[]>
}

// 告警 GET /api/dashboard/admin/alerts
export function getAlerts(): Promise<AlertItem[]> {
  return request.get('/dashboard/admin/alerts') as unknown as Promise<AlertItem[]>
}

// ============ 药房工作台 ============

// 设备状态数量
export interface DeviceStatusCount {
  online: number // 在线
  offline: number // 离线
  fault: number // 故障
  maintenance: number // 维护中
}

// 库存预警项（后端字段：lowStockDrugs）
export interface StockAlertItem {
  drugId: number
  drugName: string
  currentStock: number
  threshold: number        // ← alertLine 改成 threshold
  unit?: string
}



// 今日处方概览
export interface PrescriptionOverview {
  pending: number // 待处理
  processing: number // 进行中
  completed: number // 已完成
}

// 药房工作台数据
export interface PharmacyWorkbenchData {
  deviceStatus: DeviceStatusCount
  lowStockDrugs: StockAlertItem[]
  prescriptionOverview: PrescriptionOverview
}



// 药房工作台 GET /api/dashboard/pharmacy?pharmacyId={当前用户药房ID}
export function getPharmacyWorkbench(pharmacyId: number): Promise<PharmacyWorkbenchData> {
  return request.get('/dashboard/pharmacy', {
    params: { pharmacyId }
  }) as unknown as Promise<PharmacyWorkbenchData>
}
