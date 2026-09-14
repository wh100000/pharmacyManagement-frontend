import request from '@/utils/request'

// 分页结果（与后端 MyBatis-Plus Page 结构约定一致）
export interface PageResult<T> {
  records: T[]
  total: number
  current?: number
  size?: number
}

// 设备状态
export const DeviceStatus = {
  /** 停用 */
  DISABLED: 0,
  /** 正常 */
  NORMAL: 1
} as const

// 激活状态
export const ActivationStatus = {
  /** 未激活 */
  INACTIVE: 0,
  /** 已激活 */
  ACTIVE: 1
} as const

// 设备实体
export interface Device {
  id: number
  deviceCode: string
  modelId: number
  modelName?: string
  pharmacyId?: number
  pharmacyName?: string
  location?: string
  status: number
  activationStatus: number
  activationCode?: string
  createTime: string
  updateTime?: string
}

// 分页查询参数
export interface DeviceQuery {
  pageNum: number
  pageSize: number
  deviceCode?: string
  status?: number
  pharmacyId?: number
}

// 新增/编辑表单
export interface DeviceForm {
  id?: number
  deviceCode: string
  modelId: number | undefined
  pharmacyId?: number
  location?: string
}

// 激活码结果
export interface ActivationCodeResult {
  activationCode: string
}

// 激活参数
export interface ActivateParams {
  activationCode: string
}

// 绑定药房参数
export interface BindPharmacyParams {
  pharmacyId: number
}

// 分页查询设备 GET /api/device/page
export function getDevicePage(params: DeviceQuery): Promise<PageResult<Device>> {
  return request.get('/device/page', { params }) as unknown as Promise<PageResult<Device>>
}

// 新增设备 POST /api/device
export function createDevice(data: DeviceForm): Promise<Device> {
  return request.post('/device', data) as unknown as Promise<Device>
}

// 编辑设备 PUT /api/device/{id}
export function updateDevice(id: number, data: DeviceForm): Promise<Device> {
  return request.put(`/device/${id}`, data) as unknown as Promise<Device>
}

// 删除设备 DELETE /api/device/{id}
export function deleteDevice(id: number): Promise<void> {
  return request.delete(`/device/${id}`) as unknown as Promise<void>
}

// 生成激活码 POST /api/device/{id}/generate-activation-code
export function generateActivationCode(id: number): Promise<ActivationCodeResult> {
  return request.post(`/device/${id}/generate-activation-code`) as unknown as Promise<ActivationCodeResult>
}

// 激活设备 POST /api/device/{id}/activate
export function activateDevice(id: number, data: ActivateParams): Promise<Device> {
  return request.post(`/device/${id}/activate`, data) as unknown as Promise<Device>
}

// 绑定药房 POST /api/device/{id}/bind-pharmacy
export function bindPharmacy(id: number, data: BindPharmacyParams): Promise<Device> {
  return request.post(`/device/${id}/bind-pharmacy`, data) as unknown as Promise<Device>
}
