import request from './request'

/**
 * 首页数据看板：返回当前登录人可见范围内的各项统计
 */
export function getStatsSummary() {
  return request.get('/stats/summary')
}
