<script setup>
import { nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import { changeUserEnabled, createUser, getUserPage, resetUserPassword } from '@/api/user'
import { getDoctorPage } from '@/api/doctor'
import { useUserStore } from '@/stores/user'
import { formatTime, roleText } from '@/utils/format'

const userStore = useUserStore()

const ROLE_OPTIONS = [
  { value: 'DOCTOR', label: '医生' },
  { value: 'PATIENT', label: '患者' }
]

/* ---------------- 列表 ---------------- */
const loading = ref(false)
const rows = ref([])
const total = ref(0)

const query = reactive({ pageNo: 1, pageSize: 10, username: '', role: null, enabled: null })

async function loadData() {
  loading.value = true
  try {
    const page = await getUserPage(query)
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
  query.username = ''
  query.role = null
  query.enabled = null
  handleSearch()
}

/* ---------------- 开账号 ---------------- */
const createVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const doctors = ref([])

const form = reactive({
  username: '',
  password: '',
  role: 'DOCTOR',
  realName: '',
  doctorId: null
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 32, message: '密码长度必须在 6~32 位之间', trigger: 'blur' }
  ],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }],
  doctorId: [{ required: true, message: '医生账号必须绑定医生', trigger: 'change' }]
}

async function openCreate() {
  Object.assign(form, { username: '', password: '', role: 'DOCTOR', realName: '', doctorId: null })
  createVisible.value = true
  if (!doctors.value.length) {
    const page = await getDoctorPage({ pageNo: 1, pageSize: 100 })
    doctors.value = page.records || []
  }
  nextTick(() => formRef.value?.clearValidate())
}

async function submitCreate() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    await createUser({
      username: form.username,
      password: form.password,
      role: form.role,
      realName: form.realName || form.username,
      // 患者账号先不绑 patientId，患者首次锁号时后端会按身份证自动绑定
      doctorId: form.role === 'DOCTOR' ? form.doctorId : null
    })
    ElMessage.success('账号创建成功')
    createVisible.value = false
    loadData()
  } finally {
    submitting.value = false
  }
}

/* ---------------- 启停 ---------------- */
async function handleEnabledChange(row) {
  // 管理员停用自己会导致直接登不进来，提前拦住
  if (row.id === userStore.userInfo?.userId) {
    row.enabled = !row.enabled
    ElMessage.warning('不能停用当前登录的账号')
    return
  }
  try {
    await changeUserEnabled(row.id, row.enabled)
    ElMessage.success(row.enabled ? '已启用' : '已停用')
  } catch (e) {
    row.enabled = !row.enabled
  }
}

/* ---------------- 重置密码 ---------------- */
const resetVisible = ref(false)
const resetSubmitting = ref(false)
const resetFormRef = ref()
const resetRow = ref(null)
const resetForm = reactive({ newPassword: '' })

const resetRules = {
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 32, message: '密码长度必须在 6~32 位之间', trigger: 'blur' }
  ]
}

function openReset(row) {
  resetRow.value = row
  resetForm.newPassword = ''
  resetVisible.value = true
  nextTick(() => resetFormRef.value?.clearValidate())
}

async function submitReset() {
  const valid = await resetFormRef.value.validate().catch(() => false)
  if (!valid) return

  resetSubmitting.value = true
  try {
    await resetUserPassword(resetRow.value.id, resetForm.newPassword)
    ElMessage.success('密码已重置')
    resetVisible.value = false
  } finally {
    resetSubmitting.value = false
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
        <span class="toolbar__title">账号列表</span>
        <el-button type="primary" @click="openCreate">开通账号</el-button>
      </div>
    </template>

    <el-form inline @submit.prevent>
      <el-form-item label="用户名">
        <el-input
          v-model="query.username"
          placeholder="支持模糊查询"
          clearable
          style="width: 160px"
          @keyup.enter="handleSearch"
        />
      </el-form-item>
      <el-form-item label="角色">
        <el-select v-model="query.role" placeholder="全部角色" clearable style="width: 130px">
          <el-option label="管理员" value="ADMIN" />
          <el-option v-for="r in ROLE_OPTIONS" :key="r.value" :label="r.label" :value="r.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="query.enabled" placeholder="全部" clearable style="width: 110px">
          <el-option label="启用" :value="true" />
          <el-option label="停用" :value="false" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="rows" border stripe>
      <el-table-column type="index" label="#" width="60" :index="indexMethod" />
      <el-table-column prop="username" label="用户名" min-width="120" />
      <el-table-column prop="realName" label="姓名" min-width="100" />
      <el-table-column label="角色" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.role === 'ADMIN' ? 'danger' : row.role === 'DOCTOR' ? 'primary' : 'success'">
            {{ roleText(row.role) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="doctorId" label="绑定医生 ID" width="120" align="center">
        <template #default="{ row }">{{ row.doctorId || '-' }}</template>
      </el-table-column>
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-switch v-model="row.enabled" @change="handleEnabledChange(row)" />
        </template>
      </el-table-column>
      <el-table-column label="创建时间" min-width="170">
        <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="120" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openReset(row)">重置密码</el-button>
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

    <!-- 开通账号 -->
    <el-dialog v-model="createVisible" title="开通账号" width="520px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="角色" prop="role">
          <el-radio-group v-model="form.role" @change="form.doctorId = null">
            <el-radio v-for="r in ROLE_OPTIONS" :key="r.value" :value="r.value">{{ r.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" maxlength="50" placeholder="登录用户名" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="form.password" type="password" show-password maxlength="32" placeholder="6~32 位" />
        </el-form-item>
        <el-form-item label="姓名">
          <el-input v-model="form.realName" maxlength="50" placeholder="不填则默认用用户名" />
        </el-form-item>
        <el-form-item v-if="form.role === 'DOCTOR'" label="绑定医生" prop="doctorId">
          <el-select v-model="form.doctorId" filterable placeholder="请选择医生" style="width: 100%">
            <el-option
              v-for="d in doctors"
              :key="d.id"
              :label="`${d.doctorName}（${d.deptName || ''}）`"
              :value="d.id"
            />
          </el-select>
          <span class="form-tip">一个医生只能绑一个账号</span>
        </el-form-item>
        <el-form-item v-else label="绑定患者">
          <span class="form-tip">患者账号首次挂号时按身份证自动绑定，无需手动选择</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitCreate">确定</el-button>
      </template>
    </el-dialog>

    <!-- 重置密码 -->
    <el-dialog v-model="resetVisible" title="重置密码" width="420px" destroy-on-close>
      <el-form ref="resetFormRef" :model="resetForm" :rules="resetRules" label-width="90px">
        <el-form-item label="账号">
          <span>{{ resetRow?.username }}</span>
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="resetForm.newPassword"
            type="password"
            show-password
            maxlength="32"
            placeholder="6~32 位"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="resetVisible = false">取消</el-button>
        <el-button type="primary" :loading="resetSubmitting" @click="submitReset">确定</el-button>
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
  color: #909399;
}
</style>
