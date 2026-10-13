<template>
  <el-autocomplete
    v-model="innerValue"
    :fetch-suggestions="querySearch"
    :placeholder="placeholder"
    :style="{ width }"
    clearable
    @select="handleSelect"
  >
<template #default="{ item }">
  <div class="drug-suggestion">
    <span class="drug-name">{{ item.value }}</span>
    <span class="drug-code">{{ item.drugCode }}</span>
    <span class="drug-spec">{{ item.spec }}</span>
    <span class="drug-mfr">{{ item.manufacturerName }}</span>
  </div>
</template>
  </el-autocomplete>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { searchDrugs } from '@/api/drug'

const props = defineProps<{
  /** v-model 绑定的值：普通模式是关键词，valueMode 下是药品ID */
  modelValue: string | number | undefined
  placeholder?: string
  width?: string
  /** valueMode 下显示的药品名称 */
  displayValue?: string
  /** 是否返回药品ID（表单用） */
  valueMode?: boolean
  status?: number
  pharmacyId?: number
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: any): void
  (e: 'update:displayValue', value: string): void
  (e: 'select', item: any): void
}>()

const innerValue = computed({
  get: () => {
    if (props.valueMode) {
      return props.displayValue || ''
    }
    return (props.modelValue as string) || ''
  },
  set: (val: string) => {
    if (!props.valueMode) {
      emit('update:modelValue', val)
    } else {
      emit('update:displayValue', val)
    }
  }
})

async function querySearch(queryString: string, cb: (data: any[]) => void) {
  if (!queryString || queryString.length < 1) {
    cb([])
    return
  }
  try {
   const data = await searchDrugs(queryString, props.status)
    cb(data.map(item => ({
      value: item.drugName,
      id: item.id,
      drugCode: item.drugCode,
      spec: item.spec,
      manufacturerName: item.manufacturerName
    })))
  } catch (e) {
    console.error('搜索药品失败:', e)
    cb([])
  }
}

function handleSelect(item: any) {
  if (props.valueMode) {
    emit('update:modelValue', item.id)
    emit('update:displayValue', item.value)
  } else {
    emit('update:modelValue', item.value)
  }
  emit('select', item)
}
</script>

<style scoped>
.drug-suggestion {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 4px 0;
}
.drug-name {
  font-weight: 500;
  color: #303133;
}
.drug-code {
  color: #909399;
  font-size: 12px;
}
.drug-spec {
  color: #c0c4cc;
  font-size: 12px;
}
.drug-mfr {
  color: #67c23a;
  font-size: 12px;
}
</style>