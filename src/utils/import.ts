import request from './request'
import { ElMessage } from 'element-plus'

export interface ImportResult {
    total: number
    successCount: number   // 新增条数
    updateCount: number    // 更新条数
    skipCount: number      // 跳过条数
    failCount: number
    errors?: string[]
    skippedItems?: string[] // 跳过的唯一键列表
    updatedItems?: string[] // 更新的唯一键列表
}

/**
 * 导入 Excel 文件
 * @param url 导入接口地址
 * @param file 文件对象
 * @param onProgress 上传进度回调（可选）
 */
export async function importExcel(
    url: string,
    fileOrFormData: File | FormData,
    onProgress?: (percent: number) => void
): Promise<ImportResult> {
    // ★ 兼容 File 和 FormData
    let formData: FormData
    if (fileOrFormData instanceof FormData) {
        formData = fileOrFormData
    } else {
        formData = new FormData()
        formData.append('file', fileOrFormData)
    }

    try {
        const res = await request.post(url, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            },
            onUploadProgress: (progressEvent) => {
                if (onProgress && progressEvent.total) {
                    const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total)
                    onProgress(percent)
                }
            }
        })

        const data = res.data || res
        return {
    total: data.total || 0,
    successCount: data.successCount || 0,
    updateCount: data.updateCount || 0,
    skipCount: data.skipCount || 0,
    failCount: data.failCount || 0,
    errors: data.errors || [],
    skippedItems: data.skippedItems || [],
    updatedItems: data.updatedItems || []
}
    } catch (e: any) {
        console.error('导入失败:', e)
        ElMessage.error(e.response?.data?.msg || '导入失败，请检查文件格式')
        throw e
    }
}

/**
 * 校验文件类型是否为 Excel
 */
export function isValidExcelFile(file: File): boolean {
    const fileName = file.name
    const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel'
    ]
    return validTypes.includes(file.type) ||
           fileName.endsWith('.xlsx') ||
           fileName.endsWith('.xls')
}

/**
 * 获取文件大小显示
 */
export function formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

