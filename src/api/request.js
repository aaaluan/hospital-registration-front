import axios from 'axios'
import { ElMessage } from 'element-plus'
import 'element-plus/es/components/message/style/css'

/**
 * 统一的 axios 实例。
 *
 * 三个和后端约定好的点：
 * 1. baseURL 用 '/api'：开发环境由 vite 代理转发到 8080，浏览器看到的是同源请求，不会有跨域问题；
 * 2. Sa-Token 的 token 放在请求头 satoken 里（不是 Authorization）；
 * 3. 后端 HTTP 状态码永远是 200，真正的结果看响应体里的 code。
 */
const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000
})

// 请求拦截器：每个请求自动带上 token
request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('satoken')
    if (token) {
      config.headers.satoken = token
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截器：成功直接返回 data，失败统一提示
request.interceptors.response.use(
  (response) => {
    const res = response.data
    if (res.code === 200) {
      return res.data
    }
    // 401：token 过期或未登录，清掉本地状态回登录页
    if (res.code === 401) {
      localStorage.removeItem('satoken')
      localStorage.removeItem('userInfo')
      ElMessage.error('登录已过期，请重新登录')
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
      return Promise.reject(new Error(res.message || '未登录'))
    }
    ElMessage.error(res.message || '请求失败')
    return Promise.reject(new Error(res.message || '请求失败'))
  },
  (error) => {
    ElMessage.error('网络异常：' + (error.message || '请确认后端已启动'))
    return Promise.reject(error)
  }
)

export default request
