<script setup lang="ts">
// 根组件：承载路由出口 + 全局配置
import { provide } from 'vue'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import { PAGINATION_DEFAULTS } from '@/config/pagination'

// 把分页默认值 provide 给所有子组件
provide('paginationDefaults', PAGINATION_DEFAULTS)
</script>

<template>
  <el-config-provider :locale="zhCn">
    <router-view />
  </el-config-provider>
</template>

<style scoped>
/* 布局样式由各组件自行处理 */
</style>