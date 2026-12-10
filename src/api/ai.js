import request from './request'

/** 智能导诊对话：sessionId 区分会话，历史记忆由后端存 Redis */
export function chatWithAi(data) {
  return request.post('/ai/chat', data)
}

/** 清空某个会话的记忆 */
export function clearChatMemory(sessionId) {
  return request.delete(`/ai/chat/${sessionId}`)
}

/** 重建知识库（仅管理员） */
export function rebuildKnowledgeBase() {
  return request.post('/ai/kb/rebuild')
}
