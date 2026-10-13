/**
 * el-table 插槽行的通用类型。
 *
 * 背景：el-table 的 #default 插槽 row 是 DefaultRow（即 any），
 * 与具体业务类型不兼容。用这个工具类型在函数边界收口。
 *
 * 用法：
 *   function handleEdit(row: TableRow<Drug>) {
 *     const d = row as Drug   // 边界断言，内部强类型
 *   }
 */
export type TableRow<T> = T | any