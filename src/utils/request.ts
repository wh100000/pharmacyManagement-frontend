import axios, {
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig
} from 'axios'
import { ElMessage } from 'element-plus'
import { getToken, removeToken } from './auth'
import router from '@/router'
import { showError } from '@/utils/message'
import { useUserStore } from '@/stores/user'
import type { ApiResult } from '@/api/types'

const service: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json;charset=UTF-8'
  }
})

// ========== 请求拦截器：自动添加 Token ==========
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

// ========== 响应拦截器：统一处理业务错误与鉴权失败 ==========
service.interceptors.response.use(
  (response: AxiosResponse<ApiResult>) => {
    // blob 响应直接返回（文件下载）
    if (response.config.responseType === 'blob') {
      return response
    }

    const res = response.data
    if (res.code === 200 || res.code === 0) {
      return res.data as any
    }

    showError(res.msg || res.message || '请求失败')
    return Promise.reject(new Error(res.msg || res.message || '请求失败'))
  },
  (error) => {
    // ===== 1. 网络断开 / 后端没响应 =====
    if (!error.response) {
      showError('无法连接服务器，请检查网络')
      if (router.currentRoute.value.path !== '/login') {
        router.push('/login')
      }
      return Promise.reject(error)
    }

    const status = error?.response?.status
    const data = error?.response?.data

    // ===== 2. ★ 401 优先处理，不管后端返回什么 message =====
    if (status === 401) {
      handleUnauthorized()
      return Promise.reject(error)
    }

    // ===== 3. 其他状态码：优先使用后端返回的错误信息 =====
    if (data?.msg || data?.message) {
      showError(data.msg || data.message)
      return Promise.reject(error)
    }

    if (status === 403) {
      showError('没有权限访问该资源')
      if (router.currentRoute.value.path !== '/dashboard/pharmacy') {
        router.push('/dashboard/pharmacy')
      }
    } else if (status === 500) {
      showError('服务器内部错误')
    } else {
      showError(error.message || '请求失败')
    }

    return Promise.reject(error)
  }
)

// ========== 鉴权失败处理：清除 token 并跳转登录页 ==========
function handleUnauthorized() {
  try {
    const userStore = useUserStore()
    userStore.logout()
  } catch (e) {
    console.error('清 userStore 失败:', e)
  }

  removeToken()
  ElMessage.warning('登录状态已失效，请重新登录')
  if (router.currentRoute.value.path !== '/login') {
    router.push({
      path: '/login',
      query: { redirect: router.currentRoute.value.fullPath }
    })
  }
}

export default service