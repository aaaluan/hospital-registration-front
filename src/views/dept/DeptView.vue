<script setup>
import { nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import { addDept, changeDeptEnabled, deleteDept, getDeptPage, updateDept } from '@/api/dept'

/* ---------------- 列表查询 ---------------- */
const loading = ref(false)
const rows = ref([])
const total = ref(0)

const query = reactive({
  pageNo: 1,
  pageSize: 10,
  deptName: ''
})

async function loadData() {
  loading.value = true
  try {
    // 后端返回 MyBatis-Flex 的 Page：records 是当前页数据，totalRow 是总条数
    const page = await getDeptPage(query)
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
  query.deptName = ''
  handleSearch()
}

/* ---------------- 新增 / 修改 ---------------- */
const dialogVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const editingId = ref(null)

const form = reactive({
  deptName: '',
  deptCode: '',
  location: '',
  sortNo: 1
})

const rules = {
  deptName: [{ required: true, message: '请输入科室名称', trigger: 'blur' }],
  deptCode: [{ required: true, message: '请输入科室编码', trigger: 'blur' }]
}

function openCreate() {
  editingId.value = null
  Object.assign(form, { deptName: '', deptCode: '', location: '', sortNo: 1 })
  dialogVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

function openEdit(row) {
  editingId.value = row.id
  Object.assign(form, {
    deptName: row.deptName,
    deptCode: row.deptCode,
    location: row.location,
    sortNo: row.sortNo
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
      await updateDept(editingId.value, form)
      ElMessage.success('修改成功')
    } else {
      await addDept(form)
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
    await ElMessageBox.confirm(`确定删除科室「${row.deptName}」吗？`, '提示', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
  } catch (e) {
    return // 用户点了取消
  }
  await deleteDept(row.id)
  ElMessage.success('删除成功')
  loadData()
}

async function handleEnabledChange(row) {
  try {
    await changeDeptEnabled(row.id, row.enabled)
    ElMessage.success(row.enabled ? '已启用' : '已停用')
  } catch (e) {
    // 失败要把开关拨回去，否则界面和数据库不一致
    row.enabled = !row.enabled
  }
}

/* ---------------- 展示辅助 ---------------- */
function formatTime(value) {
  // 后端 LocalDateTime 序列化成 2026-12-09T17:50:00
  return value ? value.replace('T', ' ').slice(0, 19) : ''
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
        <span class="toolbar__title">科室列表</span>
        <el-button type="primary" @click="openCreate">新增科室</el-button>
      </div>
    </template>

    <el-form inline @submit.prevent>
      <el-form-item label="科室名称">
        <el-input
          v-model="query.deptName"
          placeholder="支持模糊查询"
          clearable
          style="width: 200px"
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
      <el-table-column prop="deptName" label="科室名称" min-width="140" />
      <el-table-column prop="deptCode" label="科室编码" min-width="120" />
      <el-table-column prop="location" label="科室位置" min-width="160" />
      <el-table-column prop="sortNo" label="排序" width="80" align="center" />
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-switch v-model="row.enabled" @change="handleEnabledChange(row)" />
        </template>
      </el-table-column>
      <el-table-column label="创建时间" min-width="170">
        <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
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
      :title="editingId ? '编辑科室' : '新增科室'"
      width="480px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="科室名称" prop="deptName">
          <el-input v-model="form.deptName" maxlength="50" placeholder="如：内科" />
        </el-form-item>
        <el-form-item label="科室编码" prop="deptCode">
          <el-input v-model="form.deptCode" maxlength="30" placeholder="如：NK001" />
        </el-form-item>
        <el-form-item label="科室位置">
          <el-input v-model="form.location" placeholder="如：门诊楼3层" />
        </el-form-item>
        <el-form-item label="排序号">
          <el-input-number v-model="form.sortNo" :min="1" :max="999" />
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
