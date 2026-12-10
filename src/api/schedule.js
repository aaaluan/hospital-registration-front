import request from './request'

/**
 * 分页查询排班。
 * 后端参数：pageNo、pageSize、doctorId（可选）、date（可选，yyyy-MM-dd）
 */
export function getSchedulePage(params) {
  return request.get('/schedule/page', { params })
}

/** 排班详情（编辑回显） */
export function getScheduleDetail(id) {
  return request.get(`/schedule/${id}`)
}

/** 某排班下的号源列表 */
export function getScheduleSlots(id) {
  return request.get(`/schedule/${id}/slots`)
}

/** 新增排班（后端会同时生成号源） */
export function addSchedule(data) {
  return request.post('/schedule', data)
}

/** 修改排班：只能改日期、时段、号数，且不能有号被占用 */
export function updateSchedule(id, data) {
  return request.put(`/schedule/${id}`, data)
}

/** 停诊 */
export function stopSchedule(id) {
  return request.put(`/schedule/${id}/stop`)
}

/** 恢复出诊 */
export function resumeSchedule(id) {
  return request.put(`/schedule/${id}/resume`)
}
