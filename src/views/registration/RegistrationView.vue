<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import {
  cancelRegistration,
  confirmRegistration,
  getRegistrationDetail,
  getRegistrationPage,
  lockRegistration
} from '@/api/registration'
import { getDoctorPage } from '@/api/doctor'
import { getDeptList } from '@/api/dept'
import { getSchedulePage } from '@/api/schedule'
import { useUserStore } from '@/stores/user'
import { formatFee, formatTime } from '@/utils/format'

const userStore = useUserStore()

// 患者看到的是“在线挂号”，管理员/医生看到的是“现场挂号”
const bookingLabel = computed(() =>
  userStore.userInfo?.role === 'PATIENT' ? '在线挂号' : '现场挂号'
)
const isPatient = computed(() => userStore.userInfo?.role === 'PATIENT')

const STATUS_OPTIONS = [
  { value: 0, label: '待确认' },
  { value: 1, label: '已挂号' },
  { value: 2, label: '已取消' },
  { value: 3, label: '已过期' }
]

function statusTagType(status) {
  return { 0: 'warning', 1: 'success', 2: 'info', 3: 'danger' }[status] || 'info'
}

/* ---------------- 列表 ---------------- */
const loading = ref(false)
const rows = ref([])
const total = ref(0)

const query = reactive({ pageNo: 1, pageSize: 10, status: null })

async function loadData() {
  loading.value = true
  try {
    const page = await getRegistrationPage(query)
    rows.value = page.records || []
    total.value = page.totalRow || 0
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  query.pageNo = 1
  loadData()
}

function handleReset() {
  query.status = null
  handleSearch()
}

/* ---------------- 详情 ---------------- */
const detailVisible = ref(false)
const detail = ref(null)

async function openDetail(row) {
  detail.value = await getRegistrationDetail(row.id)
  detailVisible.value = true
}

/* ---------------- 确认 / 取消 ---------------- */
async function handleConfirm(row) {
  await ElMessageBox.confirm('确认后该号源正式占用，确定吗？', '确认挂号', { type: 'info' })
  await confirmRegistration(row.id)
  ElMessage.success('确认成功')
  loadData()
}

async function handleCancel(row) {
  await ElMessageBox.confirm(`确定取消「${row.patientName}」的挂号吗？号源会释放。`, '取消挂号', {
    type: 'warning'
  })
  await cancelRegistration(row.id)
  ElMessage.success('已取消，号源已释放')
  loadData()
}

/* ---------------- 现场挂号（锁号） ---------------- */
const bookingVisible = ref(false)
const bookingSubmitting = ref(false)
const bookingFormRef = ref()
const depts = ref([])
const doctors = ref([])
const schedules = ref([])
const selectedSchedule = ref(null)

const booking = reactive({
  patientName: '',
  idCard: '',
  phone: '',
  deptId: null,
  doctorId: null,
  date: '',
  scheduleId: null
})

const bookingRules = {
  patientName: [{ required: true, message: '请输入患者姓名', trigger: 'blur' }],
  idCard: [{ required: true, message: '请输入身份证号', trigger: 'blur' }],
  doctorId: [{ required: true, message: '请选择医生', trigger: 'change' }],
  date: [{ required: true, message: '请选择就诊日期', trigger: 'change' }],
  scheduleId: [{ required: true, message: '请选择排班', trigger: 'change' }]
}

// 只有还有剩余号、且没停诊的排班才能挂
const availableSchedules = computed(() => schedules.value.filter((s) => s.status === 1 && s.remain > 0))

// 科室只是筛选条件：选了科室就只显示该科室的医生
const filteredDoctors = computed(() =>
  booking.deptId ? doctors.value.filter((d) => d.deptId === booking.deptId) : doctors.value
)

async function openBooking() {
  Object.assign(booking, {
    patientName: '',
    idCard: '',
    phone: '',
    deptId: null,
    doctorId: null,
    date: '',
    scheduleId: null
  })
  schedules.value = []
  selectedSchedule.value = null
  bookingVisible.value = true
  if (!depts.value.length) {
    depts.value = await getDeptList()
  }
  if (!doctors.value.length) {
    const page = await getDoctorPage({ pageNo: 1, pageSize: 100 })
    doctors.value = page.records || []
  }
}

// 切换科室后，原来选的医生/排班都不再匹配，必须清空
function onDeptChange() {
  booking.doctorId = null
  booking.scheduleId = null
  selectedSchedule.value = null
  schedules.value = []
}

// 医生或日期变化后重新查排班
async function loadSchedules() {
  booking.scheduleId = null
  selectedSchedule.value = null
  if (!booking.doctorId || !booking.date) {
    schedules.value = []
    return
  }
  const page = await getSchedulePage({
    pageNo: 1,
    pageSize: 100,
    doctorId: booking.doctorId,
    date: booking.date
  })
  schedules.value = page.records || []
}

function onScheduleChange(id) {
  selectedSchedule.value = schedules.value.find((s) => s.id === id) || null
}

async function submitBooking() {
  const valid = await bookingFormRef.value.validate().catch(() => false)
  if (!valid) return

  bookingSubmitting.value = true
  try {
    const lock = await lockRegistration({
      patientName: booking.patientName,
      idCard: booking.idCard,
      phone: booking.phone,
      scheduleId: booking.scheduleId
    })
    bookingVisible.value = false
    ElMessage.success(`锁号成功，第 ${lock.seqNo} 号，请在 ${formatTime(lock.expireAt)} 前完成确认`)

    // 锁号只是占位，10 分钟内不确认会被定时任务释放
    try {
      await ElMessageBox.confirm('号源已锁定，是否立即确认挂号？', '确认挂号', {
        type: 'info',
        confirmButtonText: '立即确认',
        cancelButtonText: '稍后再说'
      })
      await confirmRegistration(lock.registrationId)
      ElMessage.success('挂号成功')
    } catch (e) {
      // 用户选了稍后确认，挂号单会以"待确认"状态留在列表里
    }
    loadData()
  } finally {
    bookingSubmitting.value = false
  }
}

function indexMethod(index) {
  return (query.pageNo - 1) * query.pageSize + index + 1
}

onMounted(loadData)
</script>

<template>
  <el-card shadow="never">
    <template #header>
      <div class="toolbar">
        <span class="toolbar__title">挂号记录</span>
        <el-button type="primary" @click="openBooking">{{ bookingLabel }}</el-button>
      </div>
    </template>

    <el-form inline @submit.prevent>
      <el-form-item label="状态">
        <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 150px">
          <el-option v-for="s in STATUS_OPTIONS" :key="s.value" :label="s.label" :value="s.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="rows" border stripe>
      <el-table-column type="index" label="#" width="60" :index="indexMethod" />
      <el-table-column prop="patientName" label="患者" min-width="100" />
      <el-table-column prop="doctorName" label="医生" min-width="100" />
      <el-table-column prop="deptName" label="科室" min-width="110" />
      <el-table-column label="就诊时间" min-width="150">
        <template #default="{ row }">{{ row.workDate }} {{ row.periodText }}</template>
      </el-table-column>
      <el-table-column prop="seqNo" label="号序" width="70" align="center" />
      <el-table-column label="挂号费" width="100" align="right">
        <template #default="{ row }">{{ formatFee(row.regFee) }}</template>
      </el-table-column>
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="statusTagType(row.status)">{{ row.statusText }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="170" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openDetail(row)">详情</el-button>
          <el-button v-if="row.status === 0" link type="success" @click="handleConfirm(row)">确认</el-button>
          <el-button v-if="row.status === 0 || row.status === 1" link type="danger" @click="handleCancel(row)">
            取消
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      v-model:current-page="query.pageNo"
      v-model:page-size="query.pageSize"
      class="pager"
      background
      layout="total, sizes, prev, pager, next"
      :page-sizes="[10, 20, 50]"
      :total="total"
      @current-change="loadData"
      @size-change="handleSearch"
    />

    <!-- 详情 -->
    <el-dialog v-model="detailVisible" title="挂号详情" width="520px">
      <el-descriptions v-if="detail" :column="1" border>
        <el-descriptions-item label="挂号单号">{{ detail.id }}</el-descriptions-item>
        <el-descriptions-item label="患者">{{ detail.patientName }}</el-descriptions-item>
        <el-descriptions-item label="身份证号">{{ detail.idCard }}</el-descriptions-item>
        <el-descriptions-item label="医生">{{ detail.doctorName }}</el-descriptions-item>
        <el-descriptions-item label="科室">{{ detail.deptName }}</el-descriptions-item>
        <el-descriptions-item label="就诊时间">
          {{ detail.workDate }} {{ detail.periodText }}
        </el-descriptions-item>
        <el-descriptions-item label="号序">第 {{ detail.seqNo }} 号</el-descriptions-item>
        <el-descriptions-item label="挂号费">{{ formatFee(detail.regFee) }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="statusTagType(detail.status)">{{ detail.statusText }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="下单时间">{{ formatTime(detail.createTime) }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>

    <!-- 现场挂号 -->
    <el-dialog v-model="bookingVisible" :title="bookingLabel" width="560px" destroy-on-close>
      <el-form ref="bookingFormRef" :model="booking" :rules="bookingRules" label-width="90px">
        <el-alert
          v-if="isPatient"
          class="booking-tip"
          type="info"
          :closable="false"
          show-icon
          title="患者账号只能为本人挂号，姓名和身份证号请与账号绑定信息保持一致"
        />
        <el-form-item label="患者姓名" prop="patientName">
          <el-input v-model="booking.patientName" maxlength="30" placeholder="请输入患者姓名" />
        </el-form-item>
        <el-form-item label="身份证号" prop="idCard">
          <el-input v-model="booking.idCard" maxlength="18" placeholder="身份证号用于患者去重建档" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="booking.phone" maxlength="20" placeholder="选填" />
        </el-form-item>
        <el-form-item label="科室">
          <el-select
            v-model="booking.deptId"
            placeholder="全部科室（选填）"
            clearable
            style="width: 100%"
            @change="onDeptChange"
          >
            <el-option v-for="d in depts" :key="d.id" :label="d.deptName" :value="d.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="医生" prop="doctorId">
          <el-select v-model="booking.doctorId" filterable placeholder="请选择医生" style="width: 100%" @change="loadSchedules">
            <el-option
              v-for="d in filteredDoctors"
              :key="d.id"
              :label="`${d.doctorName}（${d.deptName || ''}）`"
              :value="d.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="就诊日期" prop="date">
          <el-date-picker
            v-model="booking.date"
            type="date"
            placeholder="选择日期"
            value-format="YYYY-MM-DD"
            style="width: 100%"
            @change="loadSchedules"
          />
        </el-form-item>
        <el-form-item label="排班" prop="scheduleId">
          <el-select v-model="booking.scheduleId" placeholder="请选择排班" style="width: 100%" @change="onScheduleChange">
            <el-option
              v-for="s in availableSchedules"
              :key="s.id"
              :label="`${s.workDate} ${s.periodText}（剩余 ${s.remain} 个号）`"
              :value="s.id"
            />
          </el-select>
          <span v-if="booking.doctorId && booking.date && !availableSchedules.length" class="form-tip">
            该医生当天暂无可挂号源
          </span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="bookingVisible = false">取消</el-button>
        <el-button type="primary" :loading="bookingSubmitting" @click="submitBooking">锁号</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.toolbar__title {
  font-size: 16px;
  font-weight: 600;
}
.pager {
  margin-top: 16px;
  justify-content: flex-end;
}
.form-tip {
  margin-left: 8px;
  font-size: 12px;
  color: #e6a23c;
}
.booking-tip {
  margin-bottom: 16px;
}
</style>
