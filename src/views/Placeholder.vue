<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
// 占位页：从路由 meta.title 读取页面标题，后续替换为真实业务页面
const title = computed(() => (route.meta.title as string) || '页面')
</script>

<template>
  <div class="placeholder">
    <el-card shadow="never" :body-style="{ padding: '48px' }">
      <el-empty :description="`${title} - 页面建设中`" />
    </el-card>
  </div>
</template>

<style scoped>
.placeholder {
  height: 100%;
}
</style>
