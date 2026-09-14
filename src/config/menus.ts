// 菜单配置：路径、标题、图标（Element Plus 全局注册的图标名）、可见角色
// 角色：admin 管理员 / pharmacist 药师 / doctor 医生
// roles 为空表示所有角色可见

export interface MenuItem {
  /** 路由路径（叶子节点必填） */
  path?: string
  /** 菜单标题 */
  title: string
  /** Element Plus 图标组件名（已在 main.ts 全局注册） */
  icon?: string
  /** 允许访问的角色列表；为空表示所有角色可见 */
  roles?: string[]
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
        roles: ['admin', 'pharmacist', 'doctor']
      },
      {
        path: '/dashboard/admin',
        title: '可视化大屏',
        icon: 'DataAnalysis',
        roles: ['admin']
      }
    ]
  },
  {
    path: '/pharmacy',
    title: '药房管理',
    icon: 'Shop',
    roles: ['admin', 'pharmacist']
  },
  {
    path: '/drug',
    title: '药品管理',
    icon: 'FirstAidKit',
    roles: ['admin', 'pharmacist']
  },
  {
    path: '/stock',
    title: '库存管理',
    icon: 'Boxes',
    roles: ['admin', 'pharmacist']
  },
  {
    path: '/prescription',
    title: '处方管理',
    icon: 'Document',
    roles: ['admin', 'pharmacist', 'doctor']
  },
  {
    path: '/device',
    title: '设备管理',
    icon: 'Setting',
    roles: ['admin']
  },
  {
    path: '/user',
    title: '用户管理',
    icon: 'User',
    roles: ['admin']
  },
  {
    path: '/role',
    title: '角色权限',
    icon: 'Lock',
    roles: ['admin']
  },
  {
    path: '/report',
    title: '报表中心',
    icon: 'TrendCharts',
    roles: ['admin', 'pharmacist']
  }
]
