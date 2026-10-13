import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  login as loginApi,
  getUserInfo,
  type LoginParams,
  type LoginData,
  type OrgRoleItem
} from '@/api/auth'
import { getToken, setToken, removeToken } from '@/utils/auth'

export const useUserStore = defineStore('user', () => {
  // ========== state ==========
  const token = ref<string>(getToken())
  const userId = ref<number | undefined>(undefined)
  const username = ref<string>('')
  const realName = ref<string>('')
  const permissions = ref<string[]>([])
  const orgRoles = ref<OrgRoleItem[]>([])   // ← 新

  // ========== getters ==========
  const hasPermission = computed(() => {
    return (code: string) => {
      if (!code) return true
      return permissions.value.includes(code)
    }
  })

  // 超管判定：userId === -1
  const isSuperAdmin = computed(() => userId.value === -1)

  // ========== actions ==========
  async function login(params: LoginParams) {
    const data: LoginData = await loginApi(params)
    if (data?.token) {
      applyUserData(data)
    }
    return data
  }

  async function fetchUserInfo() {
    const data = await getUserInfo()
    if (data) {
      applyUserData(data)
    }
    return data
  }

  function applyUserData(data: any) {
    if (data.token) {
      token.value = data.token
      setToken(data.token)
    }
    if (data.userId) {
      userId.value = data.userId
    }
    if (data.username) {
      username.value = data.username
    }
    if (data.realName || data.username) {
      realName.value = data.realName || data.username
    }
    if (data.permissions) {
      permissions.value = data.permissions
    }
    if (data.orgRoles) {
      orgRoles.value = data.orgRoles   // ← 新
    }
  }

  function logout() {
    token.value = ''
    userId.value = undefined
    username.value = ''
    realName.value = ''
    permissions.value = []
    orgRoles.value = []   // ← 新
    removeToken()
  }

  return {
    // state
    token,
    userId,
    username,
    realName,
    permissions,
    orgRoles,
    // getters
    hasPermission,
    isSuperAdmin,
    // actions
    login,
    fetchUserInfo,
    logout,
  }
})