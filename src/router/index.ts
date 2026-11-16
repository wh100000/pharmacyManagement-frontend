import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'
const Placeholder = () => import('@/views/Placeholder.vue')

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '登录', requiresAuth: false }
  },
    // 根路径重定向到登录页
  {
    path: '/',
    redirect: '/login'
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
          permission: 'dashboard:view',
          requiresAuth: true
        }
      },
      // {
      //   path: 'dashboard/admin',
      //   name: 'AdminDashboard',
      //   component: () => import('@/views/AdminDashboard.vue'),
      //   meta: {
      //     title: '可视化大屏',
      //     icon: 'DataAnalysis',
      //     permission: 'dashboard:view',
      //     requiresAuth: true
      //   }
      // },
      {
        path: 'pharmacy',
        name: 'Pharmacy',
        component: () => import('@/views/PharmacyList.vue'),
        meta: {
          title: '药房管理',
          icon: 'Shop',
          permission: 'pharmacy:view',
          requiresAuth: true
        }
      },
            {
        path: 'manufacturer',
        name: 'Manufacturer',
        component: () => import('@/views/ManufacturerList.vue'),
        meta: {
          title: '厂商字典',
          icon: 'OfficeBuilding',
          permission: 'manufacturer:view',
          requiresAuth: true
        }
      },
      {
        path: 'drug',
        name: 'Drug',
        component: () => import('@/views/DrugList.vue'),
        meta: {
          title: '药品字典',
          icon: 'FirstAidKit',
          permission: 'drug:view',
          requiresAuth: true
        }
      },
      {
        path: 'stock',
        name: 'Stock',
        component: () => import('@/views/StockList.vue'),
        meta: {
          title: '库存管理',
          icon: 'Box',
          permission: 'stock:view',
          requiresAuth: true
        }
      },
      // {
      //   path: 'prescription',
      //   name: 'Prescription',
      //   component: Placeholder,
      //   meta: {
      //     title: '处方管理',
      //     icon: 'Document',
      //     permission: 'prescription:view',
      //     requiresAuth: true
      //   }
      // },
      // {
      //   path: 'device',
      //   name: 'Device',
      //   component: () => import('@/views/Device.vue'),
      //   meta: {
      //     title: '设备管理',
      //     icon: 'Cpu',
      //     permission: 'device:view',
      //     requiresAuth: true
      //   }
      // },

      {
        path: 'user',
        name: 'User',
        component: () => import('@/views/UserList.vue'),
        meta: {
          title: '用户管理',
          icon: 'User',
          permission: 'user:view',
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
          permission: 'role:view',
          requiresAuth: true
        }
      },
      {
        path: 'api-key',
        name: 'ApiKeyList',
        component: () => import('@/views/ApiKeyList.vue'),
        meta: {
          title: 'API Key 管理',
          icon: 'Key',
          permission: 'api-key:view',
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
          permission: 'report:view',
          requiresAuth: true
        }
      },
{
  path: 'audit-log',
  name: 'AuditLog',
  component: () => import('@/views/AuditLog.vue'),
  meta: {
    title: '操作日志',
    permission: 'audit-log:view',     
    requiresAuth: true,
  },
},
{
  path: 'login-log',
  name: 'LoginLog',
  component: () => import('@/views/LoginLog.vue'),
  meta: {
    title: '登录日志',
    permission: 'login-log:view',      
    requiresAuth: true,
  },
},
{
  path: 'stock-log',
  name: 'StockLog',
  component: () => import('@/views/StockLog.vue'),
  meta: {
    title: '库存日志',
    permission: 'stock-log:view',      
    requiresAuth: true,
  },
},
      {
  path: 'profile',
  name: 'Profile',
  component: () => import('@/views/Profile.vue'),
  meta: {
    title: '个人中心',
    icon: 'UserFilled',
    requiresAuth: true,
    // ★ 不写 permission，登录即可访问
  }
}
    ]
  },
  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/Forbidden.vue'),
    meta: { title: '403', requiresAuth: false }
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

// 全局前置守卫
// 白名单：这些路径直接放行，绝不被权限拦截，避免循环
const WHITE_LIST = ['/login', '/403', '/404']

router.beforeEach(async (to, _from, next) => {
  const userStore = useUserStore()
  const hasToken = !!userStore.token
  const requiresAuth = to.meta.requiresAuth !== false

  document.title = (to.meta.title as string) || '药房管理系统'

  // 1. 白名单直接放行
  if (WHITE_LIST.includes(to.path)) {
    // 已登录还去 /login，重定向到工作台
    if (hasToken && to.path === '/login') {
      return next({ path: '/dashboard/pharmacy' })
    }
    return next()
  }

  // 2. 不需要登录的页面
  if (!requiresAuth) {
    if (hasToken && to.path === '/login') {
      return next({ path: '/dashboard/pharmacy' })
    }
    return next()
  }

  // 3. 没 token → 去登录
  if (!hasToken) {
    return next({ path: '/login', query: { redirect: to.fullPath } })
  }

  // 4. 有 token 但用户信息没加载 → 先拉
  if (!userStore.userId) {
    try {
      await userStore.fetchUserInfo()
    } catch {
      return next({ path: '/login' })
    }
  }

  // 5. 权限校验
  const requiredPermission = to.meta.permission as string | undefined
  if (requiredPermission && !userStore.permissions.includes(requiredPermission)) {
    // 不弹消息，交给 403 页面弹；避免守卫重复执行时叠屏
    if (userStore.permissions.includes('dashboard:view')) {
      return next({ path: '/dashboard/pharmacy' })
    }
    return next({ path: '/403' })
  }

  next()
})



export default router