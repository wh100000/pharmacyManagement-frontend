import axios, { type AxiosInstance, type InternalAxiosRequestConfig, type AxiosResponse } from 'axios'
import { ElMessage } from 'element-plus'
import { getToken, removeToken } from './auth'
import router from '@/router'

// 后端 API 基础路径：/api，由 Vite 代理转发到 8080 端口
const service: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json;charset=UTF-8'
  }
})

// 请求拦截器：自动添加 Token
service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器：统一处理业务错误与鉴权失败
// utils/request.ts
service.interceptors.response.use(
  (response) => {
    const res = response.data
    if (res.code === 200 || res.code === 0) {
      return res.data
    }
    ElMessage.error(res.msg || res.message || '请求失败')
    return Promise.reject(new Error(res.msg || res.message || '请求失败'))
  },
  (error) => {
    // ========== 优先使用后端返回的错误信息 ==========
    const status = error?.response?.status
    const data = error?.response?.data
    
    // 如果后端返回了错误信息，优先显示
    if (data?.msg || data?.message) {
      ElMessage.error(data.msg || data.message)
      return Promise.reject(error)
    }
    
    if (status === 401) {
      handleUnauthorized()
    } else if (status === 403) {
      ElMessage.error('没有权限访问该资源')
    } else if (status === 500) {
      ElMessage.error('服务器内部错误')
    } else {
      ElMessage.error(error.message || '请求失败')
    }
    return Promise.reject(error)
  }
)

// 鉴权失败处理：清除 token 并跳转登录页
function handleUnauthorized() {
  removeToken()
  ElMessage.warning('登录状态已失效，请重新登录')
  // 避免在登录页重复跳转
  if (router.currentRoute.value.path !== '/login') {
    router.push({
      path: '/login',
      query: { redirect: router.currentRoute.value.fullPath }
    })
  }
}

export default service
