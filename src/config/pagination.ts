/** 分页全局默认值 */
export const PAGINATION_DEFAULTS = {
  pageNum: 1,
  pageSize: 15,
  pageSizes: [15, 20, 50, 100] as number[],
  layout: 'total, sizes, prev, pager, next, jumper',
  background: true,
} as const