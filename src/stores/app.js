import { defineStore } from 'pinia'
import { ref } from 'vue'

/**
 * 全局应用状态（占位）
 */
export const useAppStore = defineStore('app', () => {
  const appName = ref('医院挂号系统')

  return { appName }
})
