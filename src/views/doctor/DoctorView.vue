<script setup>
import { nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import {
  addDoctor,
  changeDoctorEnabled,
  deleteDoctor,
  getDoctorPage,
  updateDoctor
} from '@/api/doctor'
import { getDeptList } from '@/api/dept'
import { getTitleList } from '@/api/title'
import { formatFee } from '@/utils/format'

/* ---------------- 下拉数据 ---------------- */
const depts = ref([])
const titles = ref([])

async function loadOptions() {
  // 科室/职称数据量小，直接拿全量做下拉
  const [deptData, titleData] = await Promise.all([getDeptList(), getTitleList()])
  depts.value = deptData || []
  titles.value = titleData || []
}

/* ---------------- 列表 ---------------- */
const loading = ref(false)
const rows = ref([])
const total = ref(0)

const query = reactive({ pageNo: 1, pageSize: 10, deptId: null, doctorName: '' })

async function loadData() {
  loading.value = true
  try {
    const page = await getDoctorPage(query)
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
  query.deptId = null
  query.doctorName = ''
  handleSearch()
}

/* ---------------- 新增 / 修改 ---------------- */
const dialogVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const editingId = ref(null)

// 字段与后端 DoctorForm 一致；id、enabled 由后端生成
const form = reactive({
  deptId: null,
  titleId: null,
  doctorName: '',
  gender: '男',
  specialty: '',
  intro: ''
})

const rules = {
  deptId: [{ required: true, message: '请选择科室', trigger: 'change' }],
  titleId: [{ required: true, message: '请选择职称', trigger: 'change' }],
  doctorName: [{ required: true, message: '请输入医生姓名', trigger: 'blur' }]
}

function openCreate() {
  editingId.value = null
  Object.assign(form, {
    deptId: null,
    titleId: null,
    doctorName: '',
    gender: '男',
    specialty: '',
    intro: ''
  })
  dialogVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

function openEdit(row) {
  editingId.value = row.id
  Object.assign(form, {
    deptId: row.deptId,
    titleId: row.titleId,
    doctorName: row.doctorName,
    gender: row.gender || '男',
    specialty: row.specialty || '',
    intro: row.intro || ''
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
      await updateDoctor(editingId.value, form)
      ElMessage.success('修改成功')
    } else {
      await addDoctor(form)
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    loadData()
  } finally {
    submitting.value = false
  }
}

/* ---------------- 删除 / 启停 ---------------- */
async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除医生「${row.doctorName}」吗？`, '提示', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
  } catch (e) {
    return
  }
  await deleteDoctor(row.id)
  ElMessage.success('删除成功')
  loadData()
}

async function handleEnabledChange(row) {
  try {
    await changeDoctorEnabled(row.id, row.enabled)
    ElMessage.success(row.enabled ? '已启用' : '已停用')
  } catch (e) {
    row.enabled = !row.enabled
  }
}

function indexMethod(index) {
  return (query.pageNo - 1) * query.pageSize + index + 1
}

onMounted(async () => {
  await loadOptions()
  await loadData()
})
</script>

<template>
  <el-card shadow="never">
    <template #header>
      <div class="toolbar">
        <span class="toolbar__title">医生列表</span>
        <el-button type="primary" @click="openCreate">新增医生</el-button>
      </div>
    </template>

    <el-form inline @submit.prevent>
      <el-form-item label="科室">
        <el-select v-model="query.deptId" placeholder="全部科室" clearable style="width: 160px">
          <el-option v-for="d in depts" :key="d.id" :label="d.deptName" :value="d.id" />
        </el-select>
      </el-form-item>
      <el-form-item label="姓名">
        <el-input
          v-model="query.doctorName"
          placeholder="支持模糊查询"
          clearable
          style="width: 160px"
          @keyup.enter="handleSearch"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="rows" border stripe>
      <el-table-column type="index" label="#" width="60" :index="indexMethod" />
      <el-table-column prop="doctorName" label="姓名" min-width="100" />
      <el-table-column prop="gender" label="性别" width="70" align="center" />
      <el-table-column prop="deptName" label="科室" min-width="120" />
      <el-table-column prop="titleName" label="职称" min-width="120" />
      <el-table-column label="挂号费" width="110" align="right">
        <template #default="{ row }">{{ formatFee(row.regFee) }}</template>
      </el-table-column>
      <el-table-column prop="specialty" label="擅长" min-width="180" show-overflow-tooltip />
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-switch v-model="row.enabled" @change="handleEnabledChange(row)" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="150" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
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

    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑医生' : '新增医生'"
      width="560px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="科室" prop="deptId">
          <el-select v-model="form.deptId" placeholder="请选择科室" style="width: 100%">
            <el-option v-for="d in depts" :key="d.id" :label="d.deptName" :value="d.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="职称" prop="titleId">
          <el-select v-model="form.titleId" placeholder="请选择职称" style="width: 100%">
            <el-option
              v-for="t in titles"
              :key="t.id"
              :label="`${t.titleName}（${formatFee(t.regFee)}）`"
              :value="t.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="姓名" prop="doctorName">
          <el-input v-model="form.doctorName" maxlength="30" placeholder="请输入医生姓名" />
        </el-form-item>
        <el-form-item label="性别">
          <el-radio-group v-model="form.gender">
            <el-radio value="男">男</el-radio>
            <el-radio value="女">女</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="擅长">
          <el-input
            v-model="form.specialty"
            type="textarea"
            :rows="2"
            maxlength="200"
            show-word-limit
            placeholder="如：高血压、糖尿病"
          />
        </el-form-item>
        <el-form-item label="简介">
          <el-input v-model="form.intro" type="textarea" :rows="3" placeholder="医生个人简介" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">确定</el-button>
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
</style>
