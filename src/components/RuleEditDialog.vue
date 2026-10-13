<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import type { TableRow } from '@/types/table'
import { Plus, Delete } from '@element-plus/icons-vue'
import {
  saveRule,
  testParse,
  type ManufacturerBarcodeRule,
  type BarcodeParseResult
} from '@/api/manufacturer-barcode-rule'


const props = defineProps<{
  modelValue: boolean
  manufacturerId: number
  editData?: ManufacturerBarcodeRule | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'success'): void
}>()

const visible = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v)
})

// ===== 选项 =====
const FIELD_OPTIONS = [
  { value: 'manufacturerDrugCode', label: '大包装码' },
  { value: 'batchNo', label: '批号' },
  { value: 'expiryDate', label: '有效期' },
  { value: 'productionDate', label: '生产日期' },
  { value: 'quantity', label: '入库数量' },
  { value: 'specQuantity', label: '装量/规格' },
  { value: 'equivalent', label: '当量' },
  { value: 'density', label: '密度' },
  { value: 'custom', label: '自定义' }
]

const TYPE_OPTIONS = [
  { value: 'fixed', label: '固定位置' },
  // { value: 'regex', label: '正则' },
  // { value: 'delimiter', label: '分隔符' }
]

const FORMAT_OPTIONS = [
  { value: '', label: '不转换' },
  { value: 'yyMMdd', label: 'yyMMdd → yyyy-MM-dd' },
  { value: 'yyyyMM', label: 'yyyyMM → 当月最后一天' },
  { value: 'yyMM', label: 'yyMM → 当月最后一天' },
  { value: 'yyyyMMdd', label: 'yyyyMMdd → yyyy-MM-dd' },
  { value: 'yMM', label: 'yMM → 模糊年份+月（如 406 → 2024-06）' } 
]

// ===== 表单 =====
const formRef = ref()
const form = reactive<ManufacturerBarcodeRule>({
  manufacturerId: 0,
  ruleName: '',
  ruleType: 'fixed',
  barcodeLength: undefined,
  pattern: '',
  fields: '',
  sample: '',
  priority: 0,
  status: 1,
  remark: ''
})

interface FieldRow {
  key: string
  customKey?: string
  order?: number 
  type: 'fixed' | 'regex' | 'delimiter'
  start?: number
  len?: number
  regexPattern?: string
  group?: number
  delimiter?: string
  index?: number
  scale?: number
  format?: string
  prefix?: string
  suffix?: string
  required?: boolean
  overwrite?: boolean
  _overflow?: boolean
}

const fieldRows = ref<FieldRow[]>([])

// ★ 最大结束位置：判超长
const usedLength = computed(() => {
  let max = 0
  for (const row of fieldRows.value) {
    if (row.type !== 'fixed') continue
    const end = (row.start || 0) + (row.len || 0)
    if (end > max) max = end
  }
  return max
})

// ★ 字段总长：所有固定字段长度之和
const totalFieldLength = computed(() => {
  let sum = 0
  for (const row of fieldRows.value) {
    if (row.type === 'fixed') sum += row.len || 0
  }
  return sum
})

// ★ 剩余
const remainLength = computed(() => {
  const total = form.barcodeLength || 0
  return total > 0 ? total - usedLength.value : 0
})

// ===== 打开时初始化 =====
watch(visible, (v) => {
  if (!v) return
  if (props.editData) {
    Object.assign(form, props.editData)
    fieldRows.value = parseFields(props.editData.fields)
    checkOverflow()
  } else {
    resetForm()
  }
})

function resetForm() {
  form.id = undefined
  form.manufacturerId = props.manufacturerId
  form.ruleName = ''
  form.ruleType = 'fixed'
  form.barcodeLength = undefined
  form.pattern = ''
  form.fields = ''
  form.sample = ''
  form.priority = 0
  form.status = 1
  form.remark = ''
  fieldRows.value = [createEmptyRow()]
}

function createEmptyRow(): FieldRow {
  return {
    key: 'manufacturerDrugCode',
    type: 'fixed',
    start: 0,
    len: 4,
    scale: 1,
    required: true,
    overwrite: false
  }
}

function parseFields(json: string): FieldRow[] {
  try {
    const obj = JSON.parse(json || '{}')
    const standardKeys = FIELD_OPTIONS
      .filter(f => f.value !== 'custom')
      .map(f => f.value)

    const rows = Object.keys(obj).map(key => {
      const isStandard = standardKeys.includes(key)
      return {
        key: isStandard ? key : 'custom',
        customKey: isStandard ? undefined : key,
        ...obj[key]
      }
    })

    // ★ 按 order 排序，缺失的排最后
    rows.sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    return rows
  } catch {
    return [createEmptyRow()]
  }
}

function buildFieldsJson(): string {
  const obj: Record<string, any> = {}

  fieldRows.value.forEach((row, index) => {
    const realKey = row.key === 'custom' ? (row.customKey || '') : row.key
    if (!realKey) return

    const item: any = {
      type: row.type,
      order: index        // ★ 按当前数组顺序写 order
    }

    if (row.type === 'fixed') {
      item.start = row.start
      item.len = row.len
    } else if (row.type === 'regex') {
      item.pattern = row.regexPattern
      item.group = row.group ?? 1
    } else if (row.type === 'delimiter') {
      item.delimiter = row.delimiter
      item.index = row.index
    }
    if (row.scale != null && row.scale > 0 && row.scale !== 1) item.scale = row.scale
    if (row.format) item.format = row.format
    if (row.prefix) item.prefix = row.prefix
    if (row.suffix) item.suffix = row.suffix
    if (row.required) item.required = true
    if (row.overwrite) item.overwrite = true

    obj[realKey] = item
  })

  return JSON.stringify(obj)
}

// ===== 字段行操作 =====
function addField() {
  // ★ 新行起始 = 上一行 start + len
  const last = fieldRows.value[fieldRows.value.length - 1]
  const start = last && last.type === 'fixed'
    ? (last.start || 0) + (last.len || 0)
    : 0

  fieldRows.value.push({
    key: 'manufacturerDrugCode',
    type: 'fixed',
    start,
    len: 4,
    scale: 1,
    required: true,
    overwrite: false
  })
  checkOverflow()
}

function removeField(index: number) {
  fieldRows.value.splice(index, 1)
  checkOverflow()
}

function onKeyChange(row: TableRow<FieldRow>) {
  const r = row as FieldRow  
  if (r.key === 'custom' && !r.customKey) {
    r.customKey = ''
  }
}

// ★ 只检查溢出，不重算 start
function checkOverflow() {
  const total = form.barcodeLength || 0
  for (const row of fieldRows.value) {
    if (row.type !== 'fixed') {
      row._overflow = false
      continue
    }
    const end = (row.start || 0) + (row.len || 0)
    row._overflow = total > 0 && end > total
  }
}

// ★ 当前行最大可填长度
function getMaxLen(row: TableRow<FieldRow>): number {
  const r = row as FieldRow
  const total = form.barcodeLength || 0
  if (total <= 0) return 999
  const start = r.start || 0
  return Math.max(1, total - start)
}

// ★ 当前行最大可填起始
function getMaxStart(row: TableRow<FieldRow>): number {
  const r = row as FieldRow
  const total = form.barcodeLength || 0
  if (total <= 0) return 999
  const len = r.len || 0
  return Math.max(0, total - len)
}

// ★ 监听 start / len / barcodeLength 变化
watch(
  () => [
    form.barcodeLength,
    fieldRows.value.map(r => `${r.type}-${r.start}-${r.len}`).join(',')
  ].join('|'),
  () => checkOverflow()
)

// ===== 保存 =====
const saving = ref(false)

async function handleSave() {
  if (!form.ruleName) {
    ElMessage.warning('请输入规则名')
    return
  }
  if (fieldRows.value.length === 0) {
    ElMessage.warning('请至少配置一个字段')
    return
  }

  for (const row of fieldRows.value) {
    if (row.key === 'custom' && !row.customKey) {
      ElMessage.warning('自定义字段必须填写字段名')
      return
    }
  }

  // ★ 长度校验
  const total = form.barcodeLength || 0
  if (total > 0) {
    for (const row of fieldRows.value) {
      if (row.type !== 'fixed') continue
      const end = (row.start || 0) + (row.len || 0)
      if (end > total) {
        ElMessage.warning(`字段「${row.customKey || row.key}」超出条码长度`)
        return
      }
    }
  }

  form.fields = buildFieldsJson()
  saving.value = true
  try {
    await saveRule(form)
    ElMessage.success('保存成功')
    emit('success')
    visible.value = false
  } catch (e) {
    console.error('保存规则失败:', e)
  } finally {
    saving.value = false
  }
}

// ===== 测试解析 =====
const testVisible = ref(false)
const testBarcode = ref('')
const testResult = ref<BarcodeParseResult | null>(null)
const testing = ref(false)

function handleSampleInput(val: string) {
  if (!val) return
  const clean = val.replace(/\s+/g, '')
  if (clean !== val) {
    form.sample = clean
  }
  form.barcodeLength = clean.length
}

function handleTestBarcodeInput(val: string) {
  if (!val) return
  const clean = val.replace(/\s+/g, '')
  if (clean !== val) {
    testBarcode.value = clean
  }
}

function openTest() {
  testBarcode.value = form.sample || ''
  testResult.value = null
  testVisible.value = true
}

async function handleTest() {
  if (!form.id) {
    ElMessage.warning('请先保存规则，再测试')
    return
  }
  testing.value = true
  try {
    testResult.value = await testParse(form.id, testBarcode.value)
  } catch (e) {
    console.error('测试解析失败:', e)
  } finally {
    testing.value = false
  }
}

interface DisplayField {
  label: string
  value: any
}

function buildDisplayFields(): DisplayField[] {
  if (!testResult.value) return []

  const result: DisplayField[] = []

  for (const row of fieldRows.value) {
    // 字段名
    const label = row.key === 'custom'
      ? (row.customKey || '自定义')
      : (FIELD_OPTIONS.find(f => f.value === row.key)?.label || row.key)

    // 值
    let value: any = null
    if (row.key === 'custom') {
      value = testResult.value.extra?.[row.customKey || '']
    } else {
      value = (testResult.value as any)[row.key]
    }

    result.push({ label, value })
  }

  return result
}
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="form.id ? '编辑条码规则' : '新增条码规则'"
    width="920px"
    top="5vh"
  >
    <el-form ref="formRef" :model="form" label-width="90px">
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="规则名" required>
            <el-input v-model="form.ruleName" placeholder="如：三九25位" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="类型">
            <el-select v-model="form.ruleType" style="width: 100%">
              <el-option
                v-for="t in TYPE_OPTIONS"
                :key="t.value"
                :label="t.label"
                :value="t.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="8">
          <el-form-item label="条码长度">
            <el-input-number v-model="form.barcodeLength" :min="0" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="优先级">
            <el-input-number v-model="form.priority" :min="0" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="状态">
            <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
          </el-form-item>
        </el-col>
      </el-row>

      <!-- <el-form-item label="匹配正则">
        <el-input v-model="form.pattern" placeholder="如：^[sS]\d{24}$，可留空" />
      </el-form-item> -->

      <el-form-item label="示例条码">
        <el-input
          v-model="form.sample"
          placeholder="用于测试解析"
          @input="handleSampleInput"
        >
          <template #append>
            <el-button @click="openTest">测试</el-button>
          </template>
        </el-input>
      </el-form-item>

      <el-form-item label="备注">
        <el-input v-model="form.remark" />
      </el-form-item>

      <el-divider content-position="left">字段映射</el-divider>

      <!-- 长度提示 -->
      <el-alert
        v-if="form.barcodeLength"
        :type="remainLength < 0 ? 'error' : 'info'"
        :closable="false"
        show-icon
        style="margin-bottom: 12px"
      >
        <template #title>
          条码总长度：{{ form.barcodeLength }}，
          已用（最大结束位置）：{{ usedLength }}，
          字段总长：{{ totalFieldLength }}，
          剩余：{{ remainLength }}
        </template>
      </el-alert>

      <el-table :data="fieldRows" border size="small" style="width: 100%">
        <el-table-column label="字段" width="180">
          <template #default="{ row }">
            <el-select v-model="row.key" size="small" @change="onKeyChange(row)">
              <el-option
                v-for="f in FIELD_OPTIONS"
                :key="f.value"
                :label="f.label"
                :value="f.value"
              />
            </el-select>
            <el-input
              v-if="row.key === 'custom'"
              v-model="row.customKey"
              size="small"
              placeholder="自定义名，如 产地"
              style="margin-top: 4px"
            />
          </template>
        </el-table-column>

        <el-table-column label="类型" width="110">
          <template #default="{ row }">
            <el-select v-model="row.type" size="small">
              <el-option
                v-for="t in TYPE_OPTIONS"
                :key="t.value"
                :label="t.label"
                :value="t.value"
              />
            </el-select>
          </template>
        </el-table-column>

        <el-table-column label="起始" width="90">
          <template #default="{ row }">
            <el-input-number
              v-if="row.type === 'fixed'"
              v-model="row.start"
              :min="0"
              :max="getMaxStart(row)"
              :class="{ 'is-overflow': row._overflow }"
              size="small"
              controls-position="right"
              style="width: 100%"
            />
          </template>
        </el-table-column>

        <el-table-column label="长度" width="90">
          <template #default="{ row }">
            <el-input-number
              v-if="row.type === 'fixed'"
              v-model="row.len"
              :min="1"
              :max="getMaxLen(row)"
              :class="{ 'is-overflow': row._overflow }"
              size="small"
              controls-position="right"
              style="width: 100%"
            />
          </template>
        </el-table-column>

        <!-- <el-table-column label="正则/分隔符" min-width="160">
          <template #default="{ row }">
            <el-input
              v-if="row.type === 'regex'"
              v-model="row.regexPattern"
              size="small"
              placeholder="正则"
            />
            <el-input
              v-else-if="row.type === 'delimiter'"
              v-model="row.delimiter"
              size="small"
              placeholder="分隔符"
            />
          </template>
        </el-table-column> -->

        <el-table-column label="系数" width="90">
          <template #default="{ row }">
            <el-input-number
              v-model="row.scale"
              :step="0.01"
              :min="0.0001"
              size="small"
              controls-position="right"
              style="width: 100%"
              placeholder="1"
            />
          </template>
        </el-table-column>

        <el-table-column label="格式" width="160">
          <template #default="{ row }">
            <el-select v-model="row.format" size="small" clearable>
              <el-option
                v-for="f in FORMAT_OPTIONS"
                :key="f.value"
                :label="f.label"
                :value="f.value"
              />
            </el-select>
          </template>
        </el-table-column>

        <el-table-column label="必填" width="60" align="center">
          <template #default="{ row }">
            <el-checkbox v-model="row.required" />
          </template>
        </el-table-column>

        <el-table-column label="覆盖" width="60" align="center">
          <template #default="{ row }">
            <el-checkbox v-model="row.overwrite" />
          </template>
        </el-table-column>

        <el-table-column label="操作" width="60" align="center">
          <template #default="{ $index }">
            <el-button link type="danger" :icon="Delete" @click="removeField($index)" />
          </template>
        </el-table-column>
      </el-table>

      <div style="margin-top: 12px">
        <el-button type="primary" :icon="Plus" size="small" @click="addField">
          添加字段
        </el-button>
      </div>
    </el-form>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
    </template>

    <!-- 测试弹窗 -->
    <el-dialog v-model="testVisible" title="解析测试" width="520px" append-to-body>
      <el-input
        v-model="testBarcode"
        placeholder="粘贴条码"
        @input="handleTestBarcodeInput"
      >
        <template #append>
          <el-button :loading="testing" @click="handleTest">解析</el-button>
        </template>
      </el-input>

      <div v-if="testResult" style="margin-top: 16px">
        <el-alert
          :type="testResult.success ? 'success' : 'error'"
          :title="testResult.message"
          :closable="false"
          show-icon
        />
        <el-descriptions
  v-if="testResult.success"
  :column="1"
  border
  style="margin-top: 12px"
>
  <el-descriptions-item
    v-for="f in buildDisplayFields()"
    :key="f.label"
    :label="f.label"
  >
    {{ f.value ?? '-' }}
  </el-descriptions-item>
</el-descriptions>
      </div>
    </el-dialog>
  </el-dialog>
</template>

<style scoped>
:deep(.is-overflow .el-input__wrapper) {
  box-shadow: 0 0 0 1px #f56c6c inset;
}
</style>