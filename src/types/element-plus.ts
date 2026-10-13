/**
 * el-cascader @change 的值类型。
 * 实际是 CascaderValue | null | undefined，
 * 但 CascaderValue 未从包根导出，用 any 兜底。
 */
export type CascaderChangeValue = any