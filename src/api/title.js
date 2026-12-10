import request from './request'

/**
 * 分页查询职称。
 * 后端参数：pageNo、pageSize、titleName（可选，模糊查询）
 */
export function getTitlePage(params) {
  return request.get('/title/page', { params })
}

/** 职称下拉列表（医生表单里选职称用） */
export function getTitleList(titleName) {
  return request.get('/title/list', { params: { titleName } })
}

/** 新增职称 */
export function addTitle(data) {
  return request.post('/title', data)
}

/** 修改职称 */
export function updateTitle(id, data) {
  return request.put(`/title/${id}`, data)
}

/** 删除职称（后端逻辑删除） */
export function deleteTitle(id) {
  return request.delete(`/title/${id}`)
}
