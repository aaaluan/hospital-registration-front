import request from './request'

/**
 * 后端健康检查
 */
export function getHealth() {
  return request.get('/health')
}
