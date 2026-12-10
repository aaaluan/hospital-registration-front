/**
 * 展示层通用格式化函数。
 * 多个页面都要用，抽出来避免每个页面复制一份。
 */

/** LocalDateTime（2026-12-09T17:50:00）→ 2026-12-09 17:50:00 */
export function formatTime(value) {
  return value ? String(value).replace('T', ' ').slice(0, 19) : ''
}

/** 金额 → ¥10.00 */
export function formatFee(value) {
  return value == null ? '' : `¥${Number(value).toFixed(2)}`
}

/** 角色值 → 中文 */
export function roleText(role) {
  const map = { ADMIN: '管理员', DOCTOR: '医生', PATIENT: '患者' }
  return map[role] || role || ''
}
