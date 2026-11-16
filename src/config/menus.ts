// 菜单配置：路径、标题、图标、权限编码
// 权限编码格式：模块:操作，如 drug:view
// permission 为空表示所有登录用户可见

export interface MenuItem {
  /** 路由路径（叶子节点必填） */
  path?: string
  /** 菜单标题 */
  title: string
  /** Element Plus 图标组件名（已在 main.ts 全局注册） */
  icon?: string
  /** 允许访问的权限编码；为空表示所有登录用户可见 */
  permission?: string
  /** 子菜单 */
  children?: MenuItem[]
}

export const menus: MenuItem[] = [
  {
    title: '工作台',
    icon: 'Monitor',
    children: [
      {
        path: '/dashboard/pharmacy',
        title: '药房工作台',
        icon: 'HomeFilled',
        permission: 'dashboard:view'
      }
      // },
      // {
      //   path: '/dashboard/admin',
      //   title: '可视化大屏',
      //   icon: 'DataAnalysis',
      //   permission: 'dashboard:view'
      // }
    ]
  },
  {
    path: '/pharmacy',
    title: '药房管理',
    icon: 'Shop',
    permission: 'pharmacy:view'
  },
    {
    path: '/manufacturer',
    title: '厂商字典',
    icon: 'OfficeBuilding',
    permission: 'manufacturer:view'
  },
  {
    path: '/drug',
    title: '药品字典',
    icon: 'FirstAidKit',
    permission: 'drug:view'
  },
  
  {
    path: '/stock',
    title: '库存管理',
    icon: 'Box',
    permission: 'stock:view'
  },
  // {
  //   path: '/prescription',
  //   title: '处方管理',
  //   icon: 'Document',
  //   permission: 'prescription:view'
  // },
  // {
  //   path: '/device',
  //   title: '设备管理',
  //   icon: 'Cpu',
  //   permission: 'device:view'
  // },

  {
    path: '/user',
    title: '用户管理',
    icon: 'User',
    permission: 'user:view'
  },
  {
    path: '/role',
    title: '角色权限',
    icon: 'Lock',
    permission: 'role:view'
  },
  {
    path: '/api-key',
    title: 'API Key 管理',
    icon: 'Key',
    permission: 'api-key:view'
  },
  {
    path: '/report',
    title: '报表中心',
    icon: 'TrendCharts',
    permission: 'report:view'
  },
  {
  title: '日志管理',
  icon: 'Document',
  children: [
    {
      title: '操作日志',
      path: '/audit-log',
      icon: 'Tickets',
      permission: 'audit-log:view',
    },
    {
      title: '登录日志',
      path: '/login-log',
      icon: 'Key',
      permission: 'login-log:view',
    },
    {
      title: '库存日志',
      path: '/stock-log',
      icon: 'Box',
      permission: 'stock-log:view',
    },
  ],
}
]