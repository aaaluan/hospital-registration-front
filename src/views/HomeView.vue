<script setup>
import { ref } from 'vue'
import { getHealth } from '@/api/health'
import { useAppStore } from '@/stores/app'

const appStore = useAppStore()

const stacks = ['Vite', 'Vue 3', 'Element Plus', 'Vue Router', 'Pinia', 'Axios']

const loading = ref(false)
const health = ref(null)

async function handleCheck() {
  loading.value = true
  try {
    health.value = await getHealth()
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="home">
    <header class="home__header">
      <h1>{{ appStore.appName }}</h1>
      <p>项目骨架已就绪，后续在此迭代挂号功能。</p>
    </header>

    <el-card class="home__card" shadow="never">
      <template #header>
        <span>技术栈</span>
      </template>
      <div class="home__tags">
        <el-tag v-for="item in stacks" :key="item" type="info" effect="plain">{{ item }}</el-tag>
      </div>
    </el-card>

    <el-card class="home__card" shadow="never">
      <template #header>
        <span>后端连通性</span>
      </template>
      <el-button type="primary" :loading="loading" @click="handleCheck">检查后端 /api/health</el-button>
      <el-descriptions v-if="health" class="home__result" :column="1" border>
        <el-descriptions-item label="服务状态">{{ health.status }}</el-descriptions-item>
        <el-descriptions-item label="应用名称">{{ health.application }}</el-descriptions-item>
        <el-descriptions-item label="版本">{{ health.version }}</el-descriptions-item>
        <el-descriptions-item label="服务端时间">{{ health.serverTime }}</el-descriptions-item>
      </el-descriptions>
    </el-card>
  </div>
</template>

<style scoped>
.home {
  max-width: 720px;
  margin: 0 auto;
  padding: 64px 16px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.home__header h1 {
  font-size: 28px;
  font-weight: 600;
}

.home__header p {
  margin-top: 8px;
  color: #909399;
}

.home__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.home__result {
  margin-top: 20px;
}
</style>
