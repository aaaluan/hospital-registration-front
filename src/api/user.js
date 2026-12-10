import request from './request'

/** 分页查询账号：pageNo、pageSize、username、role、enabled（都可选） */
export function getUserPage(params) {
  return request.get('/user/page', { params })
}

/** 开通医生 / 患者账号 */
export function createUser(data) {
  return request.post('/user', data)
}

/** 启用 / 停用账号 */
export function changeUserEnabled(id, enabled) {
  return request.put(`/user/${id}/enabled`, null, { params: { enabled } })
}

/** 管理员重置密码 */
export function resetUserPassword(id, newPassword) {
  return request.put(`/user/${id}/password`, { newPassword })
}
