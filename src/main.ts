import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './styles/main.css'
import { useUserStore } from '@/stores/user'
import { permission } from '@/directives/permission'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import MyPagination from '@/components/MyPagination/index.vue'

const app = createApp(App)

app.directive('permission', permission)
app.component('MyPagination', MyPagination)

const pinia = createPinia()
app.use(pinia)
app.use(router)

// ★ 按需引入时，locale 通过 ConfigProvider 全局配置（见下方说明）
// 或者用 ElConfigProvider 组件包一层

async function bootstrap() {
  const userStore = useUserStore()

  if (userStore.token) {
    try {
      await userStore.fetchUserInfo()
    } catch (e) {
      console.warn('获取用户信息失败，清除登录状态', e)
      userStore.logout()
    }
  }

  app.mount('#app')
}

bootstrap()