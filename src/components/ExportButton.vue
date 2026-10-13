<template>
  <el-button
    :type="type"
    :icon="Download"
    :loading="loading"
    @click="handleClick"
  >
    {{ text }}
  </el-button>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Download } from '@element-plus/icons-vue'

interface Props {
  text?: string
  type?: 'primary' | 'success' | 'warning' | 'info' | 'danger' | 'default'
}

const props = withDefaults(defineProps<Props>(), {
  text: '导出',
  type: 'warning'
})

const emit = defineEmits<{
  (e: 'click'): void | Promise<void>
}>()

const loading = ref(false)

async function handleClick() {
  loading.value = true
  try {
    await emit('click')
  } finally {
    loading.value = false
  }
}
</script>