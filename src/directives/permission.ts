import type { Directive, DirectiveBinding } from 'vue'
import { useUserStore } from '@/stores/user'

function checkPermission(
  el: HTMLElement,
  binding: DirectiveBinding<string | string[] | undefined>
) {
  const userStore = useUserStore()
  const required = binding.value

  if (!required) {
    el.style.display = ''
    return
  }

  const codes = Array.isArray(required) ? required : [required]
  const has = codes.some(c => userStore.permissions.includes(c))

  el.style.display = has ? '' : 'none'
}

export const permission: Directive = {
  mounted(el, binding) {
    checkPermission(el, binding)
  },
  updated(el, binding) {
    checkPermission(el, binding)
  }
}
/** 密码长度规则 */
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 32

/** 密码强度正则（至少包含大小写字母、数字、特殊字符中的 3 类） */
export const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,32}$/

/** 通用密码校验（返回错误信息，通过则返回空） */
export function validatePassword(password: string): string {
  if (!password) return '请输入密码'
  if (password.length < PASSWORD_MIN_LENGTH) return `密码长度不能少于 ${PASSWORD_MIN_LENGTH} 位`
  if (password.length > PASSWORD_MAX_LENGTH) return `密码长度不能超过 ${PASSWORD_MAX_LENGTH} 位`
  return ''
}


import { computed } from 'vue'

export function useHasPermission() {
  const userStore = useUserStore()

  const has = (codes: string | string[]) => {
    const list = Array.isArray(codes) ? codes : [codes]
    return list.some(c => userStore.permissions.includes(c))
  }

  const hasAny = (codes: string[]) => computed(() => has(codes))

  return { has, hasAny }
}