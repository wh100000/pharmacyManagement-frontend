import request from '@/utils/request'

export interface ManufacturerBarcodeRule {
  id?: number
  manufacturerId: number
  ruleName: string
  ruleType: 'fixed' | 'regex' | 'delimiter'
  barcodeLength?: number
  pattern?: string
  fields: string          // JSON 字符串
  sample?: string
  priority: number
  status: number          // 1启用 0禁用
  remark?: string
  createTime?: string
  updateTime?: string
}

export interface BarcodeParseResult {
  success: boolean
  message: string
  manufacturerId?: number
  ruleId?: number
  drugId?: number
  drugCode?: string
  drugName?: string
  spec?: string
  unit?: string
  manufacturerDrugCode?: string
  batchNo?: string
  productionDate?: string
  expiryDate?: string
  quantity?: number
  equivalent?: number
  density?: number
  missingFields?: string[]
  extra?: Record<string, string>
}

/** 按厂商查规则 */
export function getRuleList(manufacturerId: number): Promise<ManufacturerBarcodeRule[]> {
  return request.get('/manufacturer/barcode-rule/list', {
    params: { manufacturerId }
  }) as unknown as Promise<ManufacturerBarcodeRule[]>
}

/** 详情 */
export function getRuleDetail(id: number): Promise<ManufacturerBarcodeRule> {
  return request.get(`/manufacturer/barcode-rule/${id}`) as unknown as Promise<ManufacturerBarcodeRule>
}

/** 新增/编辑 */
export function saveRule(data: ManufacturerBarcodeRule): Promise<number> {
  return request.post('/manufacturer/barcode-rule', data) as unknown as Promise<number>
}

/** 删除 */
export function deleteRule(id: number): Promise<void> {
  return request.delete(`/manufacturer/barcode-rule/${id}`) as unknown as Promise<void>
}

/** 启用/禁用 */
export function toggleRuleStatus(id: number): Promise<void> {
  return request.post(`/manufacturer/barcode-rule/${id}/toggle-status`) as unknown as Promise<void>
}

/** 测试解析 */
export function testParse(id: number, barcode?: string): Promise<BarcodeParseResult> {
  return request.post(`/manufacturer/barcode-rule/${id}/test`, { barcode }) as unknown as Promise<BarcodeParseResult>
}