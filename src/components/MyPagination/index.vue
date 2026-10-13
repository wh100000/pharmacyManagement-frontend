<template>
  <div class="my-pagination">
    <el-pagination
      v-model:current-page="innerPageNum"
      v-model:page-size="innerPageSize"
      :page-sizes="pageSizes"
      :total="total"
      :layout="layout"
      :background="background"
      :disabled="disabled"
      @size-change="handleSizeChange"
      @current-change="handleCurrentChange"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'
import { PAGINATION_DEFAULTS } from '@/config/pagination'

const props = withDefaults(defineProps<{
  pageNum: number
  pageSize: number
  total: number
  pageSizes?: number[]
  layout?: string
  background?: boolean
  disabled?: boolean
}>(), {
  pageSizes: () => PAGINATION_DEFAULTS.pageSizes,
  layout: PAGINATION_DEFAULTS.layout,
  background: PAGINATION_DEFAULTS.background,
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:pageNum', v: number): void
  (e: 'update:pageSize', v: number): void
  (e: 'change'): void       // 统一触发"重新拉数据"
}>()

// 双向绑定代理
const innerPageNum = computed({
  get: () => props.pageNum,
  set: (v) => emit('update:pageNum', v),
})

const innerPageSize = computed({
  get: () => props.pageSize,
  set: (v) => emit('update:pageSize', v),
})

// 页码或条数改变 → 通知父组件重新拉数据
function handleSizeChange() {
  innerPageNum.value = 1   // 改变每页条数时，重置到第 1 页
  emit('change')
}

function handleCurrentChange() {
  emit('change')
}
</script>

<style scoped>
.my-pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>