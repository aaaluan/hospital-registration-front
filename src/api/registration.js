import request from './request'

/** 分页查询挂号记录：pageNo、pageSize、status（可选） */
export function getRegistrationPage(params) {
  return request.get('/registration/page', { params })
}

/** 挂号详情 */
export function getRegistrationDetail(id) {
  return request.get(`/registration/${id}`)
}

/** 锁号：提交患者信息 + 排班 id，返回 registrationId、expireAt 等 */
export function lockRegistration(data) {
  return request.post('/registration/lock', data)
}

/** 确认挂号 */
export function confirmRegistration(id) {
  return request.post(`/registration/${id}/confirm`)
}

/** 取消挂号（释放号源） */
export function cancelRegistration(id) {
  return request.post(`/registration/${id}/cancel`)
}
