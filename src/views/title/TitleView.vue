<script setup>
import { nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import { addTitle, deleteTitle, getTitlePage, updateTitle } from '@/api/title'
import { formatFee, formatTime } from '@/utils/format'

const loading = ref(false)
const rows = ref([])
const total = ref(0)

const query = reactive({ pageNo: 1, pageSize: 10, titleName: '' })

async function loadData() {
  loading.value = true
  try {
    const page = await getTitlePage(query)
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
  query.titleName = ''
  handleSearch()
}

/* ---------------- 新增 / 修改 ---------------- */
const dialogVisible = ref(false)
const submitting = ref(false)
const formRef = ref()
const editingId = ref(null)

const form = reactive({ titleName: '', titleLevel: 1, regFee: 0 })

const rules = {
  titleName: [{ required: true, message: '请输入职称名称', trigger: 'blur' }],
  titleLevel: [{ required: true, message: '请输入职称级别', trigger: 'change' }],
  regFee: [{ required: true, message: '请输入挂号费', trigger: 'change' }]
}

function openCreate() {
  editingId.value = null
  Object.assign(form, { titleName: '', titleLevel: 1, regFee: 0 })
  dialogVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

function openEdit(row) {
  editingId.value = row.id
  Object.assign(form, {
    titleName: row.titleName,
    titleLevel: row.titleLevel,
    // 后端 BigDecimal 可能序列化成字符串，统一转 number
    regFee: Number(row.regFee)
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
      await updateTitle(editingId.value, form)
      ElMessage.success('修改成功')
    } else {
      await addTitle(form)
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    loadData()
  } finally {
    submitting.value = false
  }
}

/* ---------------- 删除 ---------------- */
async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除职称「${row.titleName}」吗？`, '提示', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
  } catch (e) {
    return
  }
  await deleteTitle(row.id)
  ElMessage.success('删除成功')
  loadData()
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
        <span class="toolbar__title">职称列表</span>
        <el-button type="primary" @click="openCreate">新增职称</el-button>
      </div>
    </template>

    <el-form inline @submit.prevent>
      <el-form-item label="职称名称">
        <el-input
          v-model="query.titleName"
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
      <el-table-column prop="titleName" label="职称名称" min-width="140" />
      <el-table-column prop="titleLevel" label="级别" width="100" align="center" />
      <el-table-column label="挂号费" width="120" align="right">
        <template #default="{ row }">{{ formatFee(row.regFee) }}</template>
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
      :title="editingId ? '编辑职称' : '新增职称'"
      width="480px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="职称名称" prop="titleName">
          <el-input v-model="form.titleName" maxlength="30" placeholder="如：主任医师" />
        </el-form-item>
        <el-form-item label="级别" prop="titleLevel">
          <el-input-number v-model="form.titleLevel" :min="1" :max="99" />
          <span class="form-tip">数字越小级别越高</span>
        </el-form-item>
        <el-form-item label="挂号费" prop="regFee">
          <el-input-number v-model="form.regFee" :min="0" :max="9999" :precision="2" :step="10" />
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
.form-tip {
  margin-left: 8px;
  font-size: 12px;
  color: #909399;
}
</style>
