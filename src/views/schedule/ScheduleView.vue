<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import {
  addSchedule,
  getScheduleDetail,
  getSchedulePage,
  getScheduleSlots,
  resumeSchedule,
  stopSchedule,
  updateSchedule
} from '@/api/schedule'
import { getDoctorPage } from '@/api/doctor'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()
// 医生进入本页时只能查看自己的排班，新增/编辑/停诊按钮全部隐藏
const isAdmin = computed(() => userStore.userInfo?.role === 'ADMIN')

/* ---------------- 医生下拉 ---------------- */
const doctors = ref([])

async function loadDoctors() {
  // 医生接口只有分页，没有 /list；下拉场景最多取 100 条足够用
  const page = await getDoctorPage({ pageNo: 1, pageSize: 100 })
  doctors.value = page.records || []
}

/* ---------------- 列表 ---------------- */
const loading = ref(false)
const rows = ref([])
const total = ref(0)

const query = reactive({
  pageNo: 1,
  pageSize: 10,
  doctorId: null,
  date: null
})

async function loadData() {
  loading.value = true
  try {
    const page = await getSchedulePage(query)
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
  query.doctorId = null
  query.date = null
  handleSearch()
}

/* ---------------- 新增 / 修改 ---------------- */
const dialogVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const editingId = ref(null)

const form = reactive({
  doctorId: null,
  workDate: '',
  period: 1,
  total: 20
})

const rules = {
  doctorId: [{ required: true, message: '请选择医生', trigger: 'change' }],
  workDate: [{ required: true, message: '请选择出诊日期', trigger: 'change' }],
  period: [{ required: true, message: '请选择时段', trigger: 'change' }],
  total: [{ required: true, message: '请输入号源总数', trigger: 'change' }]
}

// 日期选择器：禁止选过去的日期（后端也有校验，这里只是提前拦住）
function disabledPastDate(date) {
  return date.getTime() < Date.now() - 24 * 60 * 60 * 1000
}

function openCreate() {
  editingId.value = null
  Object.assign(form, { doctorId: null, workDate: '', period: 1, total: 20 })
  dialogVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

async function openEdit(row) {
  // 先查详情，保证表单拿到的是数据库最新值，而不是列表里的缓存
  const detail = await getScheduleDetail(row.id)
  editingId.value = detail.id
  Object.assign(form, {
    doctorId: detail.doctorId,
    workDate: detail.workDate,
    period: detail.period,
    total: detail.total
  })
  dialogVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

async function submit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    if (editingId.value) {
      await updateSchedule(editingId.value, form)
      ElMessage.success('修改成功')
    } else {
      await addSchedule(form)
      ElMessage.success('新增成功，已自动生成号源')
    }
    dialogVisible.value = false
    loadData()
  } finally {
    submitting.value = false
  }
}

/* ---------------- 停诊 / 恢复 ---------------- */
async function handleStop(row) {
  try {
    await ElMessageBox.confirm(`确定停诊「${row.doctorName} ${row.workDate} ${row.periodText}」吗？`, '提示', {
      type: 'warning'
    })
  } catch (e) {
    return
  }
  await stopSchedule(row.id)
  ElMessage.success('已停诊')
  loadData()
}

async function handleResume(row) {
  await resumeSchedule(row.id)
  ElMessage.success('已恢复出诊')
  loadData()
}

/* ---------------- 号源查看 ---------------- */
const slotsVisible = ref(false)
const slotList = ref([])
const slotTitle = ref('')

async function openSlots(row) {
  slotList.value = await getScheduleSlots(row.id)
  slotTitle.value = `${row.doctorName} ${row.workDate} ${row.periodText} 号源`
  slotsVisible.value = true
}

function indexMethod(index) {
  return (query.pageNo - 1) * query.pageSize + index + 1
}

onMounted(async () => {
  // 医生账号不需要医生下拉，后端会强制按自己的 doctorId 过滤
  if (isAdmin.value) {
    await loadDoctors()
  }
  await loadData()
})
</script>

<template>
  <el-card shadow="never">
    <template #header>
      <div class="toolbar">
        <span class="toolbar__title">{{ isAdmin ? '排班列表' : '我的排班' }}</span>
        <el-button v-if="isAdmin" type="primary" @click="openCreate">新增排班</el-button>
      </div>
    </template>

    <el-form inline @submit.prevent>
      <el-form-item v-if="isAdmin" label="医生">
        <el-select v-model="query.doctorId" placeholder="全部医生" clearable filterable style="width: 180px">
          <el-option
            v-for="d in doctors"
            :key="d.id"
            :label="`${d.doctorName}（${d.deptName || ''}）`"
            :value="d.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="日期">
        <el-date-picker
          v-model="query.date"
          type="date"
          placeholder="选择日期"
          value-format="YYYY-MM-DD"
          clearable
          style="width: 160px"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="rows" border stripe>
      <el-table-column type="index" label="#" width="60" :index="indexMethod" />
      <el-table-column prop="doctorName" label="医生" min-width="100" />
      <el-table-column prop="deptName" label="科室" min-width="120" />
      <el-table-column prop="workDate" label="出诊日期" width="130" />
      <el-table-column prop="periodText" label="时段" width="90" align="center" />
      <el-table-column prop="total" label="号源总数" width="100" align="center" />
      <el-table-column prop="remain" label="剩余" width="90" align="center" />
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'info'">
            {{ row.status === 1 ? '正常' : '停诊' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="220" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openSlots(row)">号源</el-button>
          <template v-if="isAdmin">
            <el-button link type="primary" :disabled="row.status !== 1" @click="openEdit(row)">编辑</el-button>
            <el-button v-if="row.status === 1" link type="warning" @click="handleStop(row)">停诊</el-button>
            <el-button v-else link type="success" @click="handleResume(row)">恢复</el-button>
          </template>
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

    <!-- 新增 / 编辑 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑排班' : '新增排班'"
      width="500px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="医生" prop="doctorId">
          <el-select
            v-model="form.doctorId"
            placeholder="请选择医生"
            filterable
            :disabled="!!editingId"
            style="width: 100%"
          >
            <el-option
              v-for="d in doctors"
              :key="d.id"
              :label="`${d.doctorName}（${d.deptName || ''}）`"
              :value="d.id"
            />
          </el-select>
          <span v-if="editingId" class="form-tip">修改排班不允许换医生</span>
        </el-form-item>
        <el-form-item label="出诊日期" prop="workDate">
          <el-date-picker
            v-model="form.workDate"
            type="date"
            placeholder="选择日期"
            value-format="YYYY-MM-DD"
            :disabled-date="disabledPastDate"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="时段" prop="period">
          <el-radio-group v-model="form.period">
            <el-radio :value="1">上午</el-radio>
            <el-radio :value="2">下午</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="号源总数" prop="total">
          <el-input-number v-model="form.total" :min="1" :max="100" />
          <span class="form-tip">范围 1~100</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 号源查看 -->
    <el-dialog v-model="slotsVisible" :title="slotTitle" width="560px">
      <el-space wrap>
        <el-tag
          v-for="s in slotList"
          :key="s.id"
          :type="s.status === 0 ? 'success' : 'info'"
          effect="plain"
        >
          第{{ s.seqNo }}号 · {{ s.status === 0 ? '可挂' : '占用' }}
        </el-tag>
      </el-space>
      <p v-if="!slotList.length" class="empty-tip">暂无号源</p>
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
  color: #909399;
}
.empty-tip {
  color: #909399;
  text-align: center;
  padding: 16px 0;
}
</style>
