import { computed } from 'vue'
import { useUserStore } from '@/stores/user'

export function usePermission() {
  const userStore = useUserStore()

  const hasPermission = (code: string | string[]): boolean => {
    const codes = Array.isArray(code) ? code : [code]
    return codes.some(c => userStore.permissions.includes(c))
  }

const hasAny = (codes: string[]): boolean => hasPermission(codes)

  const hasAll = (codes: string[]): boolean => {
    return codes.every(c => userStore.permissions.includes(c))
  }
  // 放这里
  const isSuperAdmin = computed(() => userStore.userId === -1)

  return {
    hasPermission,
    hasAny,
    hasAll,
    isSuperAdmin
  }
}