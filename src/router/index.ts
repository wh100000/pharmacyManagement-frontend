import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'

// 业务页面暂用占位组件，后续逐个替换为真实页面
const Placeholder = () => import('@/views/Placeholder.vue')

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '登录', requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    redirect: '/dashboard/pharmacy',
    children: [
      {
        path: 'dashboard/pharmacy',
        name: 'PharmacyWorkbench',
        component: () => import('@/views/PharmacyWorkbench.vue'),
        meta: {
          title: '药房工作台',
          icon: 'HomeFilled',
          roles: ['admin', 'pharmacist', 'doctor'],
          requiresAuth: true
        }
      },
      {
        path: 'dashboard/admin',
        name: 'AdminDashboard',
        component: () => import('@/views/AdminDashboard.vue'),
        meta: {
          title: '可视化大屏',
          icon: 'DataAnalysis',
          roles: ['admin'],
          requiresAuth: true
        }
      },
      {
        path: 'pharmacy',
        name: 'Pharmacy',
        component: () => import('@/views/PharmacyList.vue'),
        meta: {
          title: '药房管理',
          icon: 'Shop',
          roles: ['admin', 'pharmacist'],
          requiresAuth: true
        }
      },
      {
        path: 'drug',
        name: 'Drug',
        component: () => import('@/views/DrugList.vue'),
        meta: {
          title: '药品管理',
          icon: 'FirstAidKit',
          roles: ['admin', 'pharmacist'],
          requiresAuth: true
        }
      },
      {
        path: 'stock',
        name: 'Stock',
        component: () => import('@/views/StockList.vue'),
        meta: {
          title: '库存管理',
          icon: 'Boxes',
          roles: ['admin', 'pharmacist'],
          requiresAuth: true
        }
      },
      {
        path: 'prescription',
        name: 'Prescription',
        component: Placeholder,
        meta: {
          title: '处方管理',
          icon: 'Document',
          roles: ['admin', 'pharmacist', 'doctor'],
          requiresAuth: true
        }
      },
      {
        path: 'device',
        name: 'Device',
        component: () => import('@/views/Device.vue'),
        meta: {
          title: '设备管理',
          icon: 'Setting',
          roles: ['admin'],
          requiresAuth: true
        }
      },
      {
        path: 'user',
        name: 'User',
        component: () => import('@/views/UserList.vue'),
        meta: {
          title: '用户管理',
          icon: 'User',
          roles: ['admin'],
          requiresAuth: true
        }
      },
      {
        path: 'role',
        name: 'Role',
        component: () => import('@/views/RoleList.vue'),
        meta: {
          title: '角色权限',
          icon: 'Lock',
          roles: ['admin'],
          requiresAuth: true
        }
      },
      {
        path: 'report',
        name: 'Report',
        component: () => import('@/views/Report.vue'),
        meta: {
          title: '报表中心',
          icon: 'TrendCharts',
          roles: ['admin', 'pharmacist'],
          requiresAuth: true
        }
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue'),
    meta: { title: '404', requiresAuth: false }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 全局前置守卫：鉴权 + 角色权限
router.beforeEach((to, _from, next) => {
    const userStore = useUserStore()
    const hasToken = !!userStore.token
    const requiresAuth = to.meta.requiresAuth !== false

    document.title = (to.meta.title as string) || '药房管理系统'

    if (requiresAuth) {
        if (hasToken) {
            if (to.path === '/login') {
                next({ path: '/dashboard/pharmacy' })
                return
            }
            // ========== 兼容处理：确保 userStore.roles 是数组 ==========
            const requiredRoles = (to.meta.roles as string[]) || []
            const userRoles = userStore.roles || []  // ← 防止 undefined

            if (
                requiredRoles.length > 0 &&
                userRoles.length > 0 &&
                !requiredRoles.some((r) => userRoles.includes(r))
            ) {
                next({ path: '/dashboard/pharmacy' })
            } else {
                next()
            }
        } else {
            next({ path: '/login', query: { redirect: to.fullPath } })
        }
    } else {
        next()
    }
})
export default router
