// stores/user.ts
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { login as loginApi, type LoginParams, type LoginData } from '@/api/auth'
import { getToken, setToken, removeToken } from '@/utils/auth'

export const useUserStore = defineStore('user', () => {
        // ========== 确保初始值为空数组 ==========
    const roles = ref<string[]>([])
    const token = ref<string>(getToken())
    const username = ref<string>('')
    const realName = ref<string>('')
    const roleType = ref<string>('')
    const permissions = ref<string[]>([])
    const userId = ref<number | undefined>(undefined)
    const pharmacyId = ref<number | undefined>(undefined)

    async function login(params: LoginParams) {
        const data: LoginData = await loginApi(params)  // ← 直接得到 LoginData
        if (data?.token) {
            token.value = data.token
            setToken(data.token)
            userId.value = data.userId
            username.value = data.username || ''
            realName.value = data.realName || data.username || ''
            roleType.value = data.roleType || ''
            permissions.value = data.permissions || []
            pharmacyId.value = data.pharmacyId
        }
        return data
    }

    function logout() {
        token.value = ''
        username.value = ''
        realName.value = ''
        roleType.value = ''
        permissions.value = []
        roles.value = []
        userId.value = undefined
        pharmacyId.value = undefined
        removeToken()
    }

    return {
        token,
        userId,
        username,
        realName,
        roleType,
        roles,
        permissions,
        pharmacyId,
        login,
        logout,
    }
})