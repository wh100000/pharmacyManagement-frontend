import request from './request'
import { ElMessage } from 'element-plus'

/**
 * 下载文件（通过 Blob）
 * @param url 下载接口地址
 * @param fileName 下载后的文件名
 * @param params 请求参数（可选）
 */
export async function downloadFile(
    url: string,
    fileName: string,
    params?: Record<string, any>
): Promise<void> {
    try {
        const res = await request.get(url, {
            params,
            responseType: 'blob'
        })

        // 创建下载链接
        const blob = new Blob([res.data])
        const link = document.createElement('a')
        link.href = window.URL.createObjectURL(blob)
        link.download = fileName
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        window.URL.revokeObjectURL(link.href)
    } catch (e) {
        console.error('下载失败:', e)
        ElMessage.error('下载失败，请重试')
        throw e
    }
}
const downloadingSet = new Set<string>()

const lastDownloadTime: Record<string, number> = {}
const COOLDOWN = 2000   // 2 秒

export async function downloadExcelOnce(url: string, fileName: string) {
  const now = Date.now()
  if (lastDownloadTime[url] && now - lastDownloadTime[url] < COOLDOWN) {
    return
  }
  lastDownloadTime[url] = now
  await downloadExcel(url, fileName)
}


// export async function downloadExcel(url: string, fileName: string) {
//     console.log('=== downloadExcel 开始 ===')
//     console.log('请求 URL:', url)
//     console.log('文件名:', fileName)
    
//     try {
//         const res = await request.get(url, {
//             responseType: 'blob'
//         })
        
//         console.log('响应状态:', res.status)
//         console.log('响应类型:', res.type)
//         console.log('响应数据大小:', res.data?.size)
        
//         // 检查是否是错误响应
//         if (res.data?.type === 'application/json') {
//             const text = await res.data.text()
//             console.error('后端返回错误:', text)
//             ElMessage.error('导出失败')
//             return
//         }
        
//         const blob = new Blob([res.data], {
//             type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
//         })
//         const urlObj = window.URL.createObjectURL(blob)
//         const link = document.createElement('a')
//         link.href = urlObj
//         link.download = `${fileName}.xlsx`
//         document.body.appendChild(link)
//         link.click()
//         document.body.removeChild(link)
//         window.URL.revokeObjectURL(urlObj)
        
//         console.log('=== downloadExcel 完成 ===')
//         ElMessage.success('导出成功')
//     } catch (e: any) {
//         console.error('=== downloadExcel 失败 ===')
//         console.error('错误:', e)
//         console.error('响应:', e.response)
//         ElMessage.error(e.response?.data?.msg || '导出失败')
//         throw e
//     }
// }


/**
 * 下载 Excel 文件（带 .xlsx 后缀自动补全）
 */
export function downloadExcel(url: string, fileName: string, params?: Record<string, any>) {
    const fullFileName = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`
    return downloadFile(url, fullFileName, params)
}