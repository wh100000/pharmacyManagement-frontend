import request from '@/utils/request'

export interface RegionNode {
  code: string
  name: string
  parentCode?: string
  level: number
  fullName?: string
  children?: RegionNode[]
}
export interface RegionOption {
  code: string
  name: string
}
export function getRegionList(): Promise<RegionOption[]> {
  return request.get('/region/list') as unknown as Promise<RegionOption[]>
}

// 整棵行政区划树（省级为第一级）
export function getRegionTree() {
  return request.get<RegionNode[]>('/region/tree')
}

// 按 code 反查路径，如 460105 → ['460000','460100','460105']
export function getRegionPath(code: string) {
  return request.get<string[]>('/region/path', { params: { code } })
}