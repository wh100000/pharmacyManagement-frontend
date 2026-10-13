// 后端统一返回：{ code, msg, data }
export interface ApiResult<T = unknown> {
  code: number
  msg?: string
  message?: string
  data: T
}

// 分页返回
export interface PageResult<T> {
  records: T[]
  total: number
  current?: number
  size?: number
}