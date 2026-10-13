import 'axios'
import type { AxiosRequestConfig } from 'axios'

/**
 * 扩展 AxiosInstance 方法签名。
 * 原因：响应拦截器已 return res.data，
 * 但 axios 默认类型仍为 Promise<AxiosResponse<T>>，
 * 这里对齐为 Promise<T>，使类型与运行时一致。
 */
declare module 'axios' {
  interface AxiosInstance {
    request<T = any>(config: AxiosRequestConfig): Promise<T>
    get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>
    delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>
    head<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>
    options<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>
    post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T>
    put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T>
    patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T>
  }
}