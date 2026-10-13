<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import type { FormInstance, FormRules } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { showSuccess, showError } from '@/utils/message'
import type { LoginParams } from '@/api/auth'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const loginFormRef = ref<FormInstance>()
const loading = ref(false)

const loginForm = reactive<LoginParams>({
  username: '',
  password: ''
})

const rules: FormRules<LoginParams> = {
  username: [
    {
      validator: (_rule, value, callback) => {
        if (!value) return callback(new Error('请输入用户名'))
        if (value.length > 20) return callback(new Error('用户名不能超过 20 个字符'))
        callback()
      },
      trigger: 'blur'
    }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' }
  ]
}

/** 防止 Open Redirect：只允许站内路径 */
function safeRedirect(redirect: unknown): string {
  const path = typeof redirect === 'string' ? redirect : ''
  if (path.startsWith('/') && !path.startsWith('//')) {
    return path
  }
  return '/dashboard/pharmacy'
}

async function handleLogin(): Promise<void> {
  if (!loginFormRef.value) return

  try {
    await loginFormRef.value.validate()
  } catch {
    return
  }

  if (loading.value) return
  loading.value = true

  try {
    await userStore.login(loginForm)
    showSuccess('登录成功')
    router.push(safeRedirect(route.query.redirect))
  } catch (error: any) {
    const msg =
      error?.response?.data?.message ||
      error?.message ||
      '登录失败，请稍后重试'
    showError(msg)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-container">
    <div class="login-bg"></div>
    <el-card class="login-card" shadow="always">
      <div class="login-header">
        <!-- <div class="logo"> -->
          <!-- <el-icon :size="40" color="#fff"><FirstAidKit /></el-icon> -->
        <!-- </div> -->
          <img src="/logo.png" alt="药房管理系统" class="logo-img" width="80" height="80" />

        <h1 class="login-title">药房管理系统</h1>
        <p class="login-subtitle">Pharmacy Management System</p>
      </div>

      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="rules"
        label-width="0"
        size="large"
        @keyup.enter="handleLogin"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入用户名"
            :prefix-icon="User"
            clearable
          />
        </el-form-item>
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            :prefix-icon="Lock"
            show-password
            clearable
          />
        </el-form-item>
        <el-form-item>
          <el-button
            type="primary"
            class="login-btn"
            :loading="loading"
            @click="handleLogin"
          >
            {{ loading ? '登录中...' : '登 录' }}
          </el-button>
        </el-form-item>
      </el-form>

      <div class="login-footer">
        <span>© 2026 药房管理系统</span>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.login-container {
  position: relative;
  height: 100%;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: linear-gradient(135deg, #1e3c72 0%, #2a5298 50%, #667eea 100%);
}

/* 背景装饰圆 */
.login-bg {
  position: absolute;
  inset: 0;
  background-image:
    radial-gradient(circle at 20% 30%, rgba(255, 255, 255, 0.12) 0%, transparent 40%),
    radial-gradient(circle at 80% 70%, rgba(255, 255, 255, 0.10) 0%, transparent 40%);
  pointer-events: none;
}

.login-card {
  position: relative;
  z-index: 1;
  width: 420px;
  border-radius: 16px;
  border: none;
  padding: 10px 20px 20px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.login-header {
  text-align: center;
  margin-bottom: 28px;
}

.logo {
  width: 72px;
  height: 72px;
  margin: 0 auto 16px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  box-shadow: 0 8px 20px rgba(102, 126, 234, 0.4);
}

.login-title {
  font-size: 24px;
  font-weight: 700;
  color: #1e3c72;
  letter-spacing: 2px;
  margin: 0;
}

.login-subtitle {
  font-size: 12px;
  color: #909399;
  margin-top: 6px;
  letter-spacing: 1px;
}

.login-btn {
  width: 100%;
  font-size: 16px;
  letter-spacing: 4px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  height: 44px;
}

.login-btn:hover {
  opacity: 0.9;
}

.login-footer {
  text-align: center;
  color: #c0c4cc;
  font-size: 12px;
  margin-top: 8px;
}
</style>
