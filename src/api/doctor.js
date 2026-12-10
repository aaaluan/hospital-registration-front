import request from './request'

/** 分页查询医生：pageNo、pageSize、deptId（可选）、doctorName（可选） */
export function getDoctorPage(params) {
  return request.get('/doctor/page', { params })
}

/** 新增医生 */
export function addDoctor(data) {
  return request.post('/doctor', data)
}

/** 修改医生 */
export function updateDoctor(id, data) {
  return request.put(`/doctor/${id}`, data)
}

/** 删除医生（后端逻辑删除） */
export function deleteDoctor(id) {
  return request.delete(`/doctor/${id}`)
}

/** 启用 / 停用医生 */
export function changeDoctorEnabled(id, enabled) {
  return request.put(`/doctor/${id}/enabled`, null, { params: { enabled } })
}
