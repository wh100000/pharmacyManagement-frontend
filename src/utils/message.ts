import { ElMessage } from 'element-plus'

const DEFAULT_DURATION = 3000

function show(
  type: 'success' | 'error' | 'warning' | 'info',
  msg: string,
  duration = DEFAULT_DURATION,
) {
  // 关键：先清掉所有旧消息（含正在淡出的），再弹新的
  ElMessage.closeAll()
  ElMessage({ message: msg, type, duration })
}

export const showError = (msg: string, duration?: number) => show('error', msg, duration)
export const showSuccess = (msg: string, duration?: number) => show('success', msg, duration)
export const showWarning = (msg: string, duration?: number) => show('warning', msg, duration)
export const showInfo = (msg: string, duration?: number) => show('info', msg, duration)