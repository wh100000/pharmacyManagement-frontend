<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showWarning } from '@/utils/message'

const router = useRouter()

onMounted(() => {
  showWarning('没有权限访问该页面')
})
</script>

<template>
  <div class="forbidden">
    <h1>403</h1>
    <p>抱歉，你没有权限访问该页面</p>
    <el-button type="primary" @click="router.push('/dashboard/pharmacy')">
      返回工作台
    </el-button>
  </div>
</template>

<style scoped>
.forbidden {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
  gap: 12px;
}
.forbidden h1 {
  font-size: 72px;
  margin: 0;
  color: #f56c6c;
}
</style>