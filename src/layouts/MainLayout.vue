<template>
    <el-container class="layout">
        <!-- 左侧菜单栏 -->
        <el-aside :width="isCollapse ? '64px' : '210px'" class="aside">
            <div class="logo">
                <!-- <el-icon :size="24" color="#fff"><FirstAidKit /></el-icon> -->
                <img src="/logo.png" alt="药房管理系统" class="logo-img" width="60" height="60" />
                <span v-show="!isCollapse" class="logo-text">{{ systemTitle }}</span>
            </div>
            <el-menu
                :default-active="activeMenu"
                :collapse="isCollapse"
                :collapse-transition="false"
                background-color="#304156"
                text-color="#bfcbd9"
                active-text-color="#ffd04b"
                @select="handleSelect"
            >
                <template v-for="item in filteredMenus" :key="item.path || item.title">
                    <!-- 含子菜单 -->
                    <el-sub-menu
                        v-if="item.children && item.children.length"
                        :index="item.title"
                    >
                        <template #title>
                            <el-icon><component :is="item.icon" /></el-icon>
                            <span>{{ item.title }}</span>
                        </template>
                        <el-menu-item
                            v-for="child in item.children"
                            :key="child.path || child.title"
                            :index="child.path || ''"
                        >
                            <el-icon><component :is="child.icon" /></el-icon>
                            <template #title>{{ child.title }}</template>
                        </el-menu-item>
                    </el-sub-menu>

                    <!-- 普通菜单项 -->
                    <el-menu-item v-else :index="item.path || ''">
                        <el-icon><component :is="item.icon" /></el-icon>
                        
                        <template #title>{{ item.title }}</template>
                    </el-menu-item>
                </template>
                
            </el-menu>
        </el-aside>

        <el-container>
            <!-- 顶部导航栏 -->
            <el-header class="header">
                <div class="header-left">
                    <el-icon class="collapse-btn" :size="20" @click="toggleCollapse">
                        <Fold v-if="!isCollapse" />
                        <Expand v-else />
                    </el-icon>
                    <span class="page-title">{{ route.meta.title }}</span>
                </div>

                <div class="header-right">
                    <el-dropdown @command="handleCommand">
                        <span class="user-info">
                            <el-avatar :size="32" class="avatar">
                                <el-icon><UserFilled /></el-icon>
                            </el-avatar>
                            <span class="username">
                                {{ userStore.realName || userStore.username || '用户' }}
                            </span>
                            <el-icon><ArrowDown /></el-icon>
                        </span>
                        <template #dropdown>
                            <el-dropdown-menu>
                                    <el-dropdown-item
      v-if="!isSuperAdmin"
      command="profile" :icon="UserFilled"
    >
    个人中心</el-dropdown-item>
                                <el-dropdown-item command="logout" :icon="SwitchButton">
                                    退出登录
                                </el-dropdown-item>
                            </el-dropdown-menu>
                        </template>
                    </el-dropdown>
                </div>
            </el-header>

            <!-- 内容区 -->
            <el-main class="main">
                <router-view />
            </el-main>
        </el-container>
    </el-container>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
    Fold,
    Expand,
    ArrowDown,
    UserFilled,
    SwitchButton,
    FirstAidKit
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { menus, type MenuItem } from '@/config/menus'
import { showSuccess } from '@/utils/message'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const systemTitle = '药房管理系统'
const isCollapse = ref(false)

const activeMenu = computed(() => route.path)
const isSuperAdmin = computed(() => userStore.userId === -1)
// ★ 用 permission 判断
function hasPermission(item: MenuItem): boolean {
    if (!item.permission) return true
    return userStore.hasPermission(item.permission)
}

const filteredMenus = computed<MenuItem[]>(() => {
    return menus
        .map((item) => {
            if (item.children) {
                return { ...item, children: item.children.filter(hasPermission) }
            }
            return item
        })
        .filter((item) => {
            if (item.children) return item.children.length > 0
            return hasPermission(item)
        })
})

function toggleCollapse() {
    isCollapse.value = !isCollapse.value
}

function handleSelect(index: string) {
    router.push(index)
}

function handleCommand(command: string) {
      if (command === 'profile') {
    router.push('/profile')
    return
  }
    if (command === 'logout') handleLogout()
}

async function handleLogout() {
    try {
        await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
            type: 'warning',
            confirmButtonText: '退出',
            cancelButtonText: '取消'
        })
        userStore.logout()
        router.push('/login')
    } catch {
        // 用户取消
    }
}
</script>

<style scoped>
.layout {
    height: 100%;
}

/* ===== 侧边栏 ===== */
.aside {
    background-color: #1a3a1a;
    transition: width 0.28s;
    overflow-x: hidden;
}

/* Logo 区 */
.logo {
    height: 60px;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 1px;
    background-color: #ffffff;
    border-bottom: 1px solid rgba(103, 194, 58, 0.15);
    overflow: hidden;
    white-space: nowrap;
}

.logo-text {
    color:  #67c23a;
    font-size: 20px;
    font-weight: 600;
}

/* ===== 菜单 ===== */
.aside :deep(.el-menu) {
    background-color: transparent; 
    --el-menu-bg-color: transparent; 
    --el-menu-text-color: #c8d6c8;
    --el-menu-hover-bg-color: #245024;
    --el-menu-active-color: #67c23a;
    border-right: none;
}

.aside :deep(.el-menu-item.is-active) {
    background-color: rgba(103, 194, 58, 0.15);
    border-right: 3px solid #67c23a;
}

/* 折叠时隐藏文字 */
.aside :deep(.el-menu--collapse .el-sub-menu__title span),
.aside :deep(.el-menu--collapse .el-menu-item span) {
    height: 0;
    width: 0;
    overflow: hidden;
    visibility: hidden;
}

/* ===== 顶栏 ===== */
.header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background-color: #fff;
    border-bottom: 1px solid #e6e6e6;
    box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
    padding: 0 20px;
}

.header-left {
    display: flex;
    align-items: center;
    gap: 16px;
}

.collapse-btn {
    cursor: pointer;
    color: #5a5e66;
}

.collapse-btn:hover {
    color: #67c23a;
}

.page-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
}

.header-right {
    display: flex;
    align-items: center;
}

.user-info {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    color: #606266;
    outline: none;
}

.avatar {
    background-color: #67c23a;   /* 改成品牌绿 */
}

/* ===== 主内容区 ===== */
.main {
    background-color: #f0f2f5;
    padding: 20px;
}
</style>