<template>
  <el-dialog
    :model-value="modelValue"
    :title="title"
    width="520px"
    @update:model-value="emit('update:modelValue', $event)"
    @closed="handleClosed"
  >
    <!-- 额外表单项插槽（如库存的药房选择、药品的厂商选择） -->
    <slot name="extra" />

    <!-- 模式选择 -->
    <el-form-item label="导入模式" label-width="80px" style="margin-bottom: 12px">
      <el-radio-group v-model="importMode">
        <el-radio value="skip">跳过已存在</el-radio>
        <el-radio value="update">覆盖已存在</el-radio>
        <el-radio value="error">遇重复报错</el-radio>
      </el-radio-group>
    </el-form-item>

    <!-- 上传区域 -->
    <el-upload
      :key="uploadKey"
      ref="uploadRef"
      drag
      :auto-upload="false"
      :limit="1"
      :accept="accept"
      :on-change="handleFileChange"
      :on-remove="handleRemoveFile"
    >
      <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
      <div class="el-upload__text">
        将 Excel 文件拖到此处，或 <em>点击上传</em>
      </div>
      <template #tip>
        <div class="el-upload__tip">
          支持 {{ accept }} 格式
          <el-button
            v-if="templateUrl"
            link
            type="primary"
            size="small"
            @click="handleDownloadTemplate"
          >
            下载模板
          </el-button>
        </div>
      </template>
    </el-upload>

    <!-- 结果展示 -->
    <div v-if="importResult" class="import-result">
      <el-divider />
      <div class="result-stats">
        <span class="success">新增：{{ importResult.successCount }}</span>
        <span class="update">更新：{{ importResult.updateCount || 0 }}</span>
        <span class="skip">跳过：{{ importResult.skipCount || 0 }}</span>
        <span class="fail">失败：{{ importResult.failCount }}</span>
        <span>总计：{{ importResult.total }}</span>
      </div>
      <div v-if="importResult.errors && importResult.errors.length" class="error-list">
        <div v-for="(err, idx) in importResult.errors" :key="idx" class="error-item">
          {{ err }}
        </div>
      </div>
    </div>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">取消</el-button>
      <el-button type="primary" :loading="importLoading" @click="submitImport">
        开始导入
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { UploadFilled } from '@element-plus/icons-vue'
import { importExcel, isValidExcelFile, type ImportResult } from '@/utils/import'
import { downloadExcel } from '@/utils/download'

interface Props {
  modelValue: boolean
  title?: string
  uploadUrl: string
  templateUrl?: string
  templateName?: string
  accept?: string
  maxSize?: number
  extraParams?: Record<string, any>
  /** ★ 新增：提交前钩子，返回 false 则阻断导入 */
  beforeSubmit?: () => boolean | Promise<boolean>
}

const props = withDefaults(defineProps<Props>(), {
  title: '导入',
  templateUrl: '',
  templateName: '导入模板',
  accept: '.xlsx,.xls',
  maxSize: 10 * 1024 * 1024,
  extraParams: () => ({}),
  beforeSubmit: undefined
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'success', result: ImportResult): void
  (e: 'error', err: any): void
}>()

// ===== 状态 =====
const uploadRef = ref()
const uploadKey = ref(0)
const importFile = ref<File | null>(null)
const importMode = ref<'skip' | 'update' | 'error'>('skip')
const importLoading = ref(false)
const importResult = ref<ImportResult | null>(null)

// ===== 文件 =====
function handleFileChange(file: any) {
  importFile.value = file.raw
  importResult.value = null
}

function handleRemoveFile() {
  importFile.value = null
  importResult.value = null
}

// ===== 关闭重置 =====
function handleClosed() {
  importFile.value = null
  importResult.value = null
  importMode.value = 'skip'
  uploadKey.value++
}

// ===== 模板下载 =====
async function handleDownloadTemplate() {
  if (!props.templateUrl) return
  await downloadExcel(props.templateUrl, props.templateName)
}

// ===== 提交导入 =====
async function submitImport() {
  // ★ 先走外部校验
  if (props.beforeSubmit) {
    const ok = await props.beforeSubmit()
    if (!ok) return
  }

  if (!importFile.value) {
    ElMessage.warning('请选择文件')
    return
  }
  if (!isValidExcelFile(importFile.value)) {
    ElMessage.error(`请上传 Excel 文件（${props.accept}）`)
    return
  }
  if (importFile.value.size > props.maxSize) {
    ElMessage.error(`文件大小不能超过 ${Math.round(props.maxSize / 1024 / 1024)}MB`)
    return
  }

  importLoading.value = true
  try {
    const formData = new FormData()
    formData.append('file', importFile.value)
    formData.append('mode', importMode.value)
    Object.entries(props.extraParams).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        formData.append(k, String(v))
      }
    })

    const result = await importExcel(props.uploadUrl, formData)
    importResult.value = result

    if (result.failCount === 0) {
      ElMessage.success(
        `新增 ${result.successCount}，更新 ${result.updateCount || 0}，跳过 ${result.skipCount || 0}`
      )
      emit('success', result)
      setTimeout(() => {
        emit('update:modelValue', false)
      }, 1500)
    } else {
      ElMessage.warning(`成功 ${result.successCount} 条，失败 ${result.failCount} 条`)
      emit('success', result)
    }
  } catch (e) {
    emit('error', e)
  } finally {
    importLoading.value = false
  }
}
</script>

<style scoped>
.import-result { margin-top: 12px; }
.result-stats { display: flex; gap: 16px; font-size: 14px; flex-wrap: wrap; }
.result-stats .success { color: #67c23a; }
.result-stats .update { color: #409eff; }
.result-stats .skip { color: #909399; }
.result-stats .fail { color: #f56c6c; }
.error-list {
  max-height: 120px; overflow-y: auto; margin-top: 8px;
  padding: 8px 12px; background: #fef0f0; border-radius: 4px;
  font-size: 13px; color: #f56c6c;
}
.error-item { padding: 2px 0; border-bottom: 1px solid #fde2e2; }
.error-item:last-child { border-bottom: none; }
</style>