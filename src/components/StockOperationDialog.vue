<template>
  <el-dialog
    v-model="visible"
    :title="dialogTitle"
    width="520px"
    @closed="resetForm"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">

      <!-- ★ 核心防呆：行内操作时，药品绝对不可修改 -->
      <el-form-item label="药品" prop="drugId">
        <template v-if="isRowOperation">
          <el-input :value="form.drugName" disabled />
        </template>
        <template v-else>
          <DrugSearchInput
            v-model="form.drugId"
            :display-value="form.drugName"
            value-mode
            :status="1"
            :pharmacy-id="form.pharmacyId"
            placeholder="输入药品名称/拼音搜索"
            width="100%"
            @update:display-value="val => form.drugName = val"
          />
        </template>
      </el-form-item>

      <el-form-item v-if="showPharmacySelect" label="药房" prop="pharmacyId">
        <el-select
          v-model="form.pharmacyId"
          placeholder="请选择药房"
          filterable
          :disabled="isRowOperation"
          style="width: 100%"
        >
          <el-option
            v-for="item in pharmacyOptions"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>

      <!-- 入库表单 -->
      <template v-if="mode === 'in'">
        <el-form-item label="批号" prop="batchNo">
          <el-input v-model="form.batchNo" placeholder="请输入批号" />
        </el-form-item>
        <el-form-item label="生产日期" prop="productionDate">
          <el-date-picker
            v-model="form.productionDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="请选择生产日期"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="有效期至" prop="expiryDate">
          <div style="display: flex; align-items: center; width: 100%; gap: 8px">
            <el-date-picker
              v-model="form.expiryDate"
              type="date"
              value-format="YYYY-MM-DD"
              placeholder="请选择有效期"
              style="flex: 1"
            />
            <el-tooltip v-if="autoExpiryHint" :content="`根据保质期 ${autoExpiryHint} 个月自动计算`" placement="top">
              <el-icon style="color: #c0c4cc; cursor: help; flex-shrink: 0"><InfoFilled /></el-icon>
            </el-tooltip>
          </div>
        </el-form-item>
        <el-form-item label="数量" prop="quantity">
          <el-input-number v-model="form.quantity" :min="1" controls-position="right" style="width: 100%" />
        </el-form-item>
        <el-form-item label="采购单号" prop="orderNo">
          <el-input v-model="form.orderNo" placeholder="请输入采购单号" />
        </el-form-item>
      </template>

      <!-- 出库表单 -->
      <template v-if="mode === 'out'">
        <el-form-item label="数量" prop="quantity">
          <el-input-number v-model="form.quantity" :min="1" controls-position="right" style="width: 100%" />
        </el-form-item>
        <el-form-item label="处方号" prop="orderNo">
          <el-input v-model="form.orderNo" placeholder="请输入处方号" />
        </el-form-item>
        <el-alert type="info" :closable="false" show-icon title="将按有效期先进先出（FIFO）自动扣减批次" />
      </template>

      <!-- 调整表单（已合并“修正有效期”功能） -->
      <template v-if="mode === 'adjust'">
        <el-form-item label="批号" prop="batchNo">
          <el-input v-model="form.batchNo" placeholder="请输入批号"  :readonly="isRowOperation" />
        </el-form-item>

        <el-form-item label="生产日期" prop="productionDate">
          <el-date-picker
            v-model="form.productionDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="请选择生产日期"
            style="width: 100%"
          />
        </el-form-item>

        <!-- 原有效期：只读展示 -->
        <el-form-item label="原有效期">
          <el-input :value="form.expiryDate || '未设置'" disabled />
        </el-form-item>

        <!-- 新有效期：可空，不填则不修改 -->
        <el-form-item label="新有效期" prop="newExpiryDate">
          <el-date-picker
            v-model="form.newExpiryDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="不修改请留空"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="新库存" prop="newQuantity">
          <el-input-number v-model="form.newQuantity" :min="0" controls-position="right" style="width: 100%" />
          <!-- ★ 核心体验：实时显示盈亏 -->
          <div v-if="isRowOperation && rowData" style="margin-top: 6px; line-height: 1.5;">
            <span style="color: #909399;">当前库存：{{ rowData.quantity }} {{ rowData.unit }}</span>
            <span style="margin: 0 8px; color: #dcdfe6;">|</span>
            <span :style="{ color: diffColor, fontWeight: 'bold' }">{{ diffText }}</span>
          </div>
        </el-form-item>

        <el-form-item label="备注" prop="remark">
          <el-input
            v-model="form.remark"
            type="textarea"
            :rows="2"
            placeholder="请输入调整/修正原因（选填）"
          />
        </el-form-item>
      </template>

    </el-form>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="submit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { InfoFilled } from '@element-plus/icons-vue'
import DrugSearchInput from '@/components/DrugSearchInput.vue'
import dayjs from 'dayjs'
import { stockIn, stockOut, stockAdjust, type Stock } from '@/api/stock'
import type { PharmacyOption } from '@/api/pharmacy'
import { getDrugList, type DrugOption } from '@/api/drug'

// ===== Props & Emits =====
const props = defineProps<{
  visible: boolean
  mode: 'in' | 'out' | 'adjust'
  rowData: Stock | null
  pharmacyOptions: PharmacyOption[]
  showPharmacySelect: boolean
}>()

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void
  (e: 'success'): void
}>()

// ===== 状态 =====
const formRef = ref<FormInstance>()
const submitting = ref(false)
const drugOptions = ref<DrugOption[]>([])

// 控制弹窗显示
const visible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

// 判断是否为行内操作（决定药品/药房是否锁定）
const isRowOperation = computed(() => !!props.rowData)

// 弹窗标题
const dialogTitle = computed(() => {
  const map = { in: '采购入库', out: '处方出库', adjust: '库存调整' }
  return map[props.mode]
})

// ===== 表单数据 =====
const form = reactive({
  id: undefined as number | undefined,
  drugId: undefined as number | undefined,
  drugName: '',
  pharmacyId: undefined as number | undefined,
  batchNo: '',
  productionDate: '',
  expiryDate: '',         // 原有效期（只读展示）
  newExpiryDate: '',      // ★ 新有效期（可空）
  quantity: undefined as number | undefined,
  orderNo: '',
  newQuantity: undefined as number | undefined,
  remark: ''              // ★ 备注
})

// ===== 表单验证规则 =====
const rules = computed<FormRules>(() => {
  const base: FormRules = {
    drugId: [{ required: true, message: '请选择药品', trigger: 'change' }],
    pharmacyId: [{ required: true, message: '请选择药房', trigger: 'change' }]
  }
  if (props.mode === 'in') {
    base.batchNo = [{ required: true, message: '请输入批号', trigger: 'blur' }]
    base.expiryDate = [{ required: true, message: '请选择有效期', trigger: 'change' }]
    base.quantity = [{ required: true, message: '请输入数量', trigger: 'blur' }]
    base.orderNo = [{ required: true, message: '请输入采购单号', trigger: 'blur' }]
  } else if (props.mode === 'out') {
    base.quantity = [{ required: true, message: '请输入数量', trigger: 'blur' }]
    base.orderNo = [{ required: true, message: '请输入处方号', trigger: 'blur' }]
  } else {
    base.batchNo = [{ required: true, message: '请选择批号', trigger: 'change' }]
    base.newQuantity = [{ required: true, message: '请输入新库存数量', trigger: 'blur' }]
  }
  return base
})

// ===== 自动计算有效期相关 =====
const autoExpiryHint = computed(() => {
  if (!form.productionDate || !form.drugId) return ''
  const drug = drugOptions.value.find(d => d.id === form.drugId)
  return drug?.shelfLifeMonths || ''
})

watch([() => form.productionDate, () => form.drugId], ([productionDate, drugId]) => {
  if (!productionDate || !drugId) return
  const drug = drugOptions.value.find(d => d.id === drugId)
  if (!drug?.shelfLifeMonths) return
  form.expiryDate = dayjs(productionDate).add(drug.shelfLifeMonths, 'month').format('YYYY-MM-DD')
})

// ===== 库存调整盈亏计算 =====
const diffText = computed(() => {
  if (!isRowOperation.value || !props.rowData || form.newQuantity === undefined) return '-'
  const diff = form.newQuantity - props.rowData.quantity
  if (diff > 0) return `盘盈 +${diff}`
  if (diff < 0) return `盘亏 ${diff}`
  return '无变化'
})

const diffColor = computed(() => {
  if (!isRowOperation.value || !props.rowData || form.newQuantity === undefined) return '#909399'
  const diff = form.newQuantity - props.rowData.quantity
  return diff > 0 ? '#67c23a' : diff < 0 ? '#f56c6c' : '#909399'
})

// ===== 生命周期 & 数据初始化 =====
watch(() => props.visible, async (val) => {
  if (val) {
    // if (drugOptions.value.length === 0) {
    //   const res = await getDrugList()
    //   drugOptions.value = res || []
    // }

    if (props.rowData) {
      Object.assign(form, {
        id: props.rowData.id,
        drugId: props.rowData.drugId,
        drugName: props.rowData.drugName,
        pharmacyId: props.rowData.pharmacyId,
        batchNo: props.rowData.batchNo,
        productionDate: props.rowData.productionDate || '',
        expiryDate: props.rowData.expiryDate || '',
        newExpiryDate: '',                                // ★ 默认空，不修改
        newQuantity: props.rowData.quantity,
        remark: ''                                        // ★ 默认空
      })
    }
  }
})

function resetForm() {
  formRef.value?.clearValidate()
  Object.assign(form, {
    id: undefined, drugId: undefined, drugName: '', pharmacyId: undefined,
    batchNo: '', productionDate: '', expiryDate: '', newExpiryDate: '',
    quantity: undefined, orderNo: '', newQuantity: undefined, remark: ''
  })
}

// ===== 提交逻辑 =====
async function submit() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    submitting.value = true
    try {
      if (props.mode === 'in') {
        await stockIn({
          drugId: form.drugId as number,
          pharmacyId: form.pharmacyId as number,
          batchNo: form.batchNo,
          productionDate: form.productionDate || undefined,
          expiryDate: form.expiryDate,
          quantity: form.quantity as number,
          orderNo: form.orderNo,
          remark: ''
        })
      } else if (props.mode === 'out') {
        await stockOut({
          drugId: form.drugId as number,
          pharmacyId: form.pharmacyId as number,
          quantity: form.quantity as number,
          prescriptionNo: form.orderNo,
          remark: ''
        })
      } else {
        // ★ 库存调整：合并了“修正有效期”功能
await stockAdjust({
  drugId: form.drugId as number,
  pharmacyId: form.pharmacyId as number,
  batchNo: form.batchNo,
  expiryDate: form.expiryDate as string,        // ★ 原有效期，必须传
  newQuantity: form.newQuantity as number,
  newExpiryDate: form.newExpiryDate || undefined, // ★ 新有效期，可空
  remark: form.remark || ''
})
      }
      ElMessage.success(`${dialogTitle.value}成功`)
      visible.value = false
      emit('success')
    } catch (e) {
      console.error(`${dialogTitle.value}失败:`, e)
    } finally {
      submitting.value = false
    }
  })
}
</script>