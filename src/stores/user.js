import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

/**
 * 登录用户状态。
 *
 * 为什么要同时写 localStorage：
 * Pinia 的数据只存在内存里，刷新页面就没了；token 和用户信息必须持久化，
 * 否则一刷新就被路由守卫踢回登录页。
 */
export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('satoken') || '')
  const userInfo = ref(JSON.parse(localStorage.getItem('userInfo') || 'null'))

  const isLogin = computed(() => !!token.value)
  const isAdmin = computed(() => userInfo.value?.role === 'ADMIN')
  const displayName = computed(() => userInfo.value?.realName || userInfo.value?.userName || '')

  /** 登录成功后保存 token 与用户信息 */
  function setLogin(data) {
    token.value = data.token
    userInfo.value = {
      userId: data.userId,
      userName: data.userName,
      realName: data.realName,
      role: data.role,
      doctorId: data.doctorId,
      patientId: data.patientId
    }
    localStorage.setItem('satoken', token.value)
    localStorage.setItem('userInfo', JSON.stringify(userInfo.value))
  }

  /** 退出登录或 token 失效时清空 */
  function clear() {
    token.value = ''
    userInfo.value = null
    localStorage.removeItem('satoken')
    localStorage.removeItem('userInfo')
  }

  return { token, userInfo, isLogin, isAdmin, displayName, setLogin, clear }
})
