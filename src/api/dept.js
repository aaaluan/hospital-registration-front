import request from './request'

/**
 * 分页查询科室。
 *
 * @param {{ pageNo: number, pageSize: number, deptName?: string }} params
 * @returns 后端 MyBatis-Flex 的 Page 对象：{ records, totalRow, pageNumber, pageSize }
 */
export function getDeptPage(params) {
  return request.get('/dept/page', { params })
}

/** 科室下拉列表 */
export function getDeptList() {
  return request.get('/dept/list')
}

/** 新增科室 */
export function addDept(data) {
  return request.post('/dept', data)
}

/** 修改科室 */
export function updateDept(id, data) {
  return request.put(`/dept/${id}`, data)
}

/** 删除科室（后端是逻辑删除） */
export function deleteDept(id) {
  return request.delete(`/dept/${id}`)
}

/** 启用 / 停用科室 */
export function changeDeptEnabled(id, enabled) {
  return request.put(`/dept/${id}/enabled`, null, { params: { enabled } })
}
