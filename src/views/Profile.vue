<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import {
  getCurrentUser,
  updateMyProfile,
  changeMyPassword,
  getMyLoginLog,
  type LoginLogItem,
} from '@/api/user'
import { useUserStore } from '@/stores/user'
import { showSuccess, showError } from '@/utils/message'
import { PAGINATION_DEFAULTS } from '@/config/pagination'
const router = useRouter()
const userStore = useUserStore()

// ===== tab =====
const activeTab = ref('basic')

// ===== 基本资料 =====
const basicRef = ref<FormInstance>()
const loading = ref(false)
const saving = ref(false)

const basicForm = reactive({
  username: '',
  realName: '',
  phone: '',
  email: '',
  status: 1,
  createTime: '',
  lastLoginTime: '',
})

const basicRules: FormRules = {
  realName: [{ max: 20, message: '姓名不能超过 20 个字符', trigger: 'blur' }],
  phone: [
    {
      pattern: /^$|^1[3-9]\d{9}$/,
      message: '手机号格式不正确',
      trigger: 'blur',
    },
  ],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }],
}

async function loadBasic() {
  loading.value = true
  try {
    const data = await getCurrentUser()
    basicForm.username = data.username || ''
    basicForm.realName = data.realName || ''
    basicForm.phone = data.phone || ''
    basicForm.email = data.email || ''
    basicForm.status = data.status ?? 1
    basicForm.createTime = data.createTime || ''
    basicForm.lastLoginTime = data.lastLoginTime || ''
  } catch (e: any) {
    showError(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function saveBasic() {
  if (!basicRef.value) return
  try {
    await basicRef.value.validate()
  } catch {
    return
  }

  if (saving.value) return
  saving.value = true
  try {
    await updateMyProfile({
      realName: basicForm.realName,
      phone: basicForm.phone,
      email: basicForm.email,
    })
    showSuccess('保存成功')
  } catch (e: any) {
    showError(e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

// ===== 修改密码 =====
const pwdRef = ref<FormInstance>()
const submitting = ref(false)

const pwdForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const pwdRules: FormRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 8, max: 32, message: '密码长度 8-32 位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (_r, value, cb) => {
        if (value !== pwdForm.newPassword) {
          cb(new Error('两次输入的密码不一致'))
        } else {
          cb()
        }
      },
      trigger: 'blur',
    },
  ],
}

async function savePassword() {
  if (!pwdRef.value) return
  try {
    await pwdRef.value.validate()
  } catch {
    return
  }

  if (submitting.value) return
  submitting.value = true

  try {
    await changeMyPassword(pwdForm)

    await ElMessageBox.alert(
      '密码修改成功，请使用新密码重新登录。',
      '提示',
      { confirmButtonText: '重新登录', type: 'success' }
    )

    userStore.logout()
    router.push('/login')
  } catch (e: any) {
    showError(e?.message || '修改失败')
  } finally {
    submitting.value = false
  }
}

// ===== 登录日志 =====
const logs = ref<LoginLogItem[]>([])
const loadingLog = ref(false)
const logPage = reactive({
  pageNum: PAGINATION_DEFAULTS.pageNum,
  pageSize: PAGINATION_DEFAULTS.pageSize,
  total: 0,
})

async function loadLogs() {
  loadingLog.value = true
  try {
    const res = await getMyLoginLog({
      pageNum: logPage.pageNum,
      pageSize: logPage.pageSize,
    })
    logs.value = res.records || []
    logPage.total = res.total || 0
  } catch (e: any) {
    showError(e?.message || '加载登录日志失败')
  } finally {
    loadingLog.value = false
  }
}

// 切到登录日志 tab 时，首次加载
watch(activeTab, (val) => {
  if (val === 'loginLog' && logs.value.length === 0) {
    loadLogs()
  }
})

// ===== 初始化 =====
onMounted(loadBasic)
</script>

<template>
  <div class="profile-page">
    <el-card shadow="never">
      <el-tabs v-model="activeTab">
        <!-- ========== 基本资料 ========== -->
        <el-tab-pane label="基本资料" name="basic">
          <el-form
            v-loading="loading"
            ref="basicRef"
            :model="basicForm"
            :rules="basicRules"
            label-width="100px"
            style="max-width: 480px; margin-top: 16px"
          >
            <el-form-item label="用户名">
              <el-input v-model="basicForm.username" disabled />
              <div class="tip">用户名是登录凭据，不可修改</div>
            </el-form-item>

            <el-form-item label="真实姓名" prop="realName">
              <el-input
                v-model="basicForm.realName"
                placeholder="请输入真实姓名"
                clearable
              />
            </el-form-item>

            <el-form-item label="手机号" prop="phone">
              <el-input
                v-model="basicForm.phone"
                placeholder="请输入手机号"
                clearable
              />
            </el-form-item>

            <el-form-item label="邮箱" prop="email">
              <el-input
                v-model="basicForm.email"
                placeholder="请输入邮箱"
                clearable
              />
            </el-form-item>

            <el-form-item label="账号状态">
              <el-tag :type="basicForm.status === 1 ? 'success' : 'danger'">
                {{ basicForm.status === 1 ? '启用' : '禁用' }}
              </el-tag>
            </el-form-item>

            <el-form-item label="注册时间">
              <span class="text">{{ basicForm.createTime || '-' }}</span>
            </el-form-item>

            <el-form-item label="最后登录">
              <span class="text">{{ basicForm.lastLoginTime || '-' }}</span>
            </el-form-item>

            <el-form-item>
              <el-button type="primary" :loading="saving" @click="saveBasic">
                保存
              </el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- ========== 修改密码 ========== -->
        <el-tab-pane label="修改密码" name="password">
          <el-alert
            title="修改密码后需要重新登录"
            type="info"
            :closable="false"
            show-icon
            style="margin: 16px 0; max-width: 480px"
          />

          <el-form
            ref="pwdRef"
            :model="pwdForm"
            :rules="pwdRules"
            label-width="100px"
            style="max-width: 480px"
          >
            <el-form-item label="原密码" prop="oldPassword">
              <el-input
                v-model="pwdForm.oldPassword"
                type="password"
                show-password
                placeholder="请输入原密码"
              />
            </el-form-item>

            <el-form-item label="新密码" prop="newPassword">
              <el-input
                v-model="pwdForm.newPassword"
                type="password"
                show-password
                placeholder="8-32 位，含大小写字母、数字、特殊字符"
              />
            </el-form-item>

            <el-form-item label="确认新密码" prop="confirmPassword">
              <el-input
                v-model="pwdForm.confirmPassword"
                type="password"
                show-password
                placeholder="请再次输入新密码"
              />
            </el-form-item>

            <el-form-item>
              <el-button
                type="primary"
                :loading="submitting"
                @click="savePassword"
              >
                确认修改
              </el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- ========== 登录日志 ========== -->
        <el-tab-pane label="登录日志" name="loginLog">
          <el-table
            v-loading="loadingLog"
            :data="logs"
            style="margin-top: 16px"
            border
          >
            <el-table-column prop="loginTime" label="时间" width="180" />
            <el-table-column prop="ip" label="IP" width="140" />
            <el-table-column
              prop="userAgent"
              label="设备"
              min-width="200"
              show-overflow-tooltip
            />
            <el-table-column label="结果" width="100" align="center">
              <template #default="{ row }">
                <el-tag :type="row.status === 1 ? 'success' : 'danger'">
                  {{ row.status === 1 ? '成功' : '失败' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column
              prop="message"
              label="说明"
              min-width="120"
              show-overflow-tooltip
            />
          </el-table>

          <el-empty
            v-if="!loadingLog && logs.length === 0"
            description="暂无登录日志"
          />

          <el-pagination
            v-if="logPage.total > 0"
            v-model:current-page="logPage.pageNum"
            v-model:page-size="logPage.pageSize"
            :total="logPage.total"
            layout="total, prev, pager, next"
            style="margin-top: 16px; justify-content: flex-end"
            @current-change="loadLogs"
          />
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<style scoped>
.profile-page {
  padding: 16px;
}
.tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}
.text {
  color: #606266;
}
</style>