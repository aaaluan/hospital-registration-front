import request from './request'

/**
 * 登录：成功返回 { token, userId, userName, realName, role, doctorId, patientId }
 */
export function login(data) {
  return request.post('/auth/login', data)
}

/**
 * 退出登录：后端注销当前 token
 */
export function logout() {
  return request.post('/auth/logout')
}

/**
 * 修改当前登录人的密码：需要传原密码和新密码
 */
export function changePassword(data) {
  return request.post('/auth/change-password', data)
}
