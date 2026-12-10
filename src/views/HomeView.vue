<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getHealth } from '@/api/health'
import { getStatsSummary } from '@/api/stats'
import { useUserStore } from '@/stores/user'
import { formatTime } from '@/utils/format'

const router = useRouter()
const userStore = useUserStore()

const role = computed(() => userStore.userInfo?.role)
const roleText = computed(() => {
  const map = { ADMIN: '管理员', DOCTOR: '医生', PATIENT: '患者' }
  return map[role.value] || '未知角色'
})

const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 6) return '夜深了'
  if (hour < 9) return '早上好'
  if (hour < 12) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
})

const today = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  weekday: 'long'
}).format(new Date())

/* ---------------- 数据看板 ---------------- */
const stats = ref({})
const statsLoading = ref(false)

const roleIntro = computed(() => {
  if (role.value === 'ADMIN') {
    const pending = stats.value.pendingCount ?? 0
    return pending > 0
      ? `全院科室、医生、排班与挂号数据在这里汇总，当前有 ${pending} 条待确认挂号需要处理。`
      : '全院科室、医生、排班与挂号数据在这里汇总，当前没有待确认挂号，系统运行平稳。'
  }
  if (role.value === 'DOCTOR') {
    return '这里只展示你名下的排班与挂号单，患者数据已按账号权限隔离。'
  }
  return '你可以查看自己的挂号记录，也可以直接进入在线挂号选择科室与医生。'
})

const primaryAction = computed(() => {
  if (role.value === 'ADMIN') return { path: '/schedule', label: '管理排班' }
  if (role.value === 'DOCTOR') return { path: '/schedule', label: '查看我的排班' }
  return { path: '/registration', label: '在线挂号' }
})

const statCards = computed(() => [
  { label: '启用科室', value: stats.value.deptCount ?? 0, note: '当前可接诊科室', tone: 'green' },
  { label: '在岗医生', value: stats.value.doctorCount ?? 0, note: '启用中的医生', tone: 'green' },
  { label: '今日出诊', value: stats.value.scheduleTodayCount ?? 0, note: '今日排班场次', tone: 'amber' },
  { label: '今日挂号', value: stats.value.registrationTodayCount ?? 0, note: '今日新增挂号', tone: 'amber' },
  { label: '待确认', value: stats.value.pendingCount ?? 0, note: '需要及时处理', tone: 'accent' },
  { label: '累计挂号', value: stats.value.totalRegistrationCount ?? 0, note: '历史挂号总量', tone: 'ink' }
])

async function loadStats() {
  statsLoading.value = true
  try {
    stats.value = await getStatsSummary()
  } finally {
    statsLoading.value = false
  }
}

/* ---------------- 快捷入口 ---------------- */
const shortcuts = computed(() => {
  if (role.value === 'ADMIN') {
    return [
      { path: '/dept', label: '科室管理', desc: '维护科室与启停状态' },
      { path: '/title', label: '职称管理', desc: '职称级别与挂号费' },
      { path: '/doctor', label: '医生管理', desc: '医生档案与出诊状态' },
      { path: '/schedule', label: '排班管理', desc: '出诊安排与号源生成' },
      { path: '/registration', label: '挂号管理', desc: '锁号、确认与退号' },
      { path: '/user', label: '账号管理', desc: '医生 / 患者登录账号' },
      { path: '/ai', label: '智能导诊', desc: '知识库问答与科室建议' }
    ]
  }
  if (role.value === 'DOCTOR') {
    return [
      { path: '/schedule', label: '我的排班', desc: '只读查看个人出诊安排' },
      { path: '/registration', label: '我的挂号', desc: '查看并处理名下挂号单' },
      { path: '/ai', label: '智能导诊', desc: '知识库问答与科室建议' }
    ]
  }
  return [
    { path: '/registration', label: '在线挂号', desc: '选择科室、医生与号源' },
    { path: '/ai', label: '智能导诊', desc: '描述症状获取就医建议' }
  ]
})

/* ---------------- 后端连通性 ---------------- */
const healthLoading = ref(false)
const health = ref(null)

async function handleCheck() {
  healthLoading.value = true
  try {
    health.value = await getHealth()
  } finally {
    healthLoading.value = false
  }
}

onMounted(loadStats)
</script>

<template>
  <div class="home">
    <!-- 欢迎区 -->
    <section class="hero">
      <div class="hero__pattern" aria-hidden="true"></div>
      <div class="hero__copy">
        <p class="hero__date">{{ today }}</p>
        <h1>{{ greeting }}，{{ userStore.displayName }}</h1>
        <p class="hero__desc">{{ roleIntro }}</p>
        <div class="hero__actions">
          <el-button type="primary" size="large" @click="router.push(primaryAction.path)">
            {{ primaryAction.label }}
          </el-button>
          <el-button size="large" :loading="statsLoading" @click="loadStats">刷新数据</el-button>
        </div>
      </div>

      <div class="hero__panel">
        <span class="hero__panel-label">待确认挂号</span>
        <strong class="hero__panel-value">{{ stats.pendingCount ?? 0 }}</strong>
        <small>确认后号源正式占用</small>
        <button type="button" class="hero__panel-link" @click="router.push('/registration')">
          去处理
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M3 8h9M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      </div>
    </section>

    <!-- 数据概览 -->
    <section class="section">
      <header class="section__head">
        <div>
          <h2>数据概览</h2>
          <p>按当前账号的数据权限实时统计</p>
        </div>
      </header>
      <div v-loading="statsLoading" class="stat-grid">
        <article
          v-for="(card, index) in statCards"
          :key="card.label"
          class="stat"
          :class="`stat--${card.tone}`"
          :style="{ '--i': index }"
        >
          <p class="stat__label">{{ card.label }}</p>
          <strong class="stat__value">{{ card.value }}</strong>
          <span class="stat__note">{{ card.note }}</span>
        </article>
      </div>
    </section>

    <!-- 快捷入口 + 账号信息 -->
    <div class="columns">
      <section class="panel">
        <header class="panel__head">
          <h2>快捷入口</h2>
          <span>{{ shortcuts.length }} 项功能</span>
        </header>
        <div class="actions">
          <button
            v-for="(item, index) in shortcuts"
            :key="item.path"
            type="button"
            class="action"
            @click="router.push(item.path)"
          >
            <span class="action__index">{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="action__body">
              <strong>{{ item.label }}</strong>
              <small>{{ item.desc }}</small>
            </span>
            <svg class="action__arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3 8h9M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </div>
      </section>

      <section class="panel">
        <header class="panel__head">
          <h2>账号信息</h2>
          <span>{{ roleText }}</span>
        </header>
        <dl class="profile">
          <div>
            <dt>用户名</dt>
            <dd>{{ userStore.userInfo?.userName }}</dd>
          </div>
          <div>
            <dt>真实姓名</dt>
            <dd>{{ userStore.userInfo?.realName || '未设置' }}</dd>
          </div>
          <div>
            <dt>角色</dt>
            <dd><span class="role-pill">{{ roleText }}</span></dd>
          </div>
          <div>
            <dt>用户 ID</dt>
            <dd class="mono">#{{ userStore.userInfo?.userId }}</dd>
          </div>
        </dl>
      </section>
    </div>

    <!-- 系统状态 -->
    <section class="panel">
      <header class="panel__head">
        <h2>系统状态</h2>
        <span>后端服务连通性</span>
      </header>
      <div class="status">
        <div class="status__left">
          <span class="status__dot" :class="{ 'is-ok': !!health }" aria-hidden="true"></span>
          <div>
            <strong>{{ health ? '服务运行正常' : '尚未检查' }}</strong>
            <small>{{ health ? `${health.application} · ${health.version}` : '点击右侧按钮检查后端服务是否可用' }}</small>
          </div>
        </div>
        <el-button :loading="healthLoading" @click="handleCheck">检查连通性</el-button>
      </div>
      <div v-if="health" class="status__grid">
        <div>
          <span>服务状态</span>
          <strong>{{ health.status }}</strong>
        </div>
        <div>
          <span>服务端时间</span>
          <strong>{{ formatTime(health.serverTime) }}</strong>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

/* ---------------- 欢迎区 ---------------- */
.hero {
  position: relative;
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  gap: 28px;
  padding: 34px 38px;
  border-radius: var(--hr-radius-lg);
  color: #f2efe6;
  background:
    radial-gradient(100% 80% at 8% 0%, rgba(58, 143, 114, 0.35) 0%, transparent 58%),
    radial-gradient(80% 70% at 100% 100%, rgba(217, 119, 69, 0.18) 0%, transparent 55%),
    linear-gradient(150deg, #0c2a24 0%, #103b31 60%, #0a231e 100%);
  overflow: hidden;
  animation: rise 0.42s ease both;
}

.hero__pattern {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: radial-gradient(80% 70% at 20% 10%, #000 10%, transparent 85%);
  pointer-events: none;
}

.hero__copy {
  position: relative;
  z-index: 1;
  max-width: 680px;
}

.hero__date {
  font-size: 11.5px;
  letter-spacing: 0.16em;
  color: rgba(242, 239, 230, 0.55);
}

.hero__copy h1 {
  margin-top: 12px;
  font-family: var(--hr-font-display);
  font-size: clamp(26px, 2.6vw, 36px);
  font-weight: 600;
  letter-spacing: 0.02em;
}

.hero__desc {
  margin-top: 12px;
  font-size: 13.5px;
  line-height: 1.8;
  color: rgba(242, 239, 230, 0.68);
}

.hero__actions {
  margin-top: 24px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.hero__actions :deep(.el-button) {
  border-color: rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.06);
  color: #f2efe6;
}

.hero__actions :deep(.el-button--primary) {
  border-color: transparent;
  background: #e8b48f;
  color: #2b160c;
  box-shadow: 0 16px 30px -18px rgba(232, 180, 143, 0.8);
}

.hero__actions :deep(.el-button--primary:hover) {
  background: #f0c3a8;
  border-color: transparent;
  color: #2b160c;
}

.hero__actions :deep(.el-button:not(.el-button--primary):hover) {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.34);
  color: #fff;
}

.hero__panel {
  position: relative;
  z-index: 1;
  flex: 0 0 208px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 22px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.07);
  backdrop-filter: blur(12px);
}

.hero__panel-label {
  font-size: 11.5px;
  letter-spacing: 0.1em;
  color: rgba(242, 239, 230, 0.6);
}

.hero__panel-value {
  margin-top: 8px;
  font-family: var(--hr-font-num);
  font-size: 48px;
  font-weight: 600;
  line-height: 1.1;
  color: #e8b48f;
}

.hero__panel small {
  margin-top: 6px;
  font-size: 11px;
  color: rgba(242, 239, 230, 0.5);
}

.hero__panel-link {
  margin-top: 18px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: 0;
  background: none;
  color: #f2efe6;
  font-size: 12.5px;
  letter-spacing: 0.04em;
  cursor: pointer;
  opacity: 0.8;
  transition: opacity 0.16s ease, gap 0.16s ease;
}

.hero__panel-link:hover {
  opacity: 1;
  gap: 10px;
}

.hero__panel-link svg {
  width: 14px;
  height: 14px;
}

/* ---------------- 数据概览 ---------------- */
.section {
  animation: rise 0.42s 0.05s ease both;
}

.section__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 14px;
}

.section__head h2 {
  font-family: var(--hr-font-display);
  font-size: 19px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.section__head p {
  margin-top: 4px;
  font-size: 11.5px;
  color: var(--hr-muted);
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 14px;
  min-height: 120px;
}

.stat {
  position: relative;
  padding: 20px 18px;
  border: 1px solid var(--hr-border);
  border-radius: 16px;
  background: var(--hr-surface);
  box-shadow: var(--hr-shadow-sm);
  overflow: hidden;
  animation: rise 0.4s calc(var(--i) * 45ms + 80ms) ease both;
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}

.stat::before {
  content: '';
  position: absolute;
  left: 0;
  top: 18px;
  bottom: 18px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--tone, var(--hr-primary));
  opacity: 0.8;
}

.stat:hover {
  transform: translateY(-2px);
  border-color: var(--hr-border-strong);
  box-shadow: var(--hr-shadow);
}

.stat--green {
  --tone: #3a8f72;
}

.stat--amber {
  --tone: #c98a2e;
}

.stat--accent {
  --tone: var(--hr-accent);
}

.stat--ink {
  --tone: #566a63;
}

.stat__label {
  font-size: 12px;
  font-weight: 500;
  color: var(--hr-muted);
}

.stat__value {
  display: block;
  margin-top: 8px;
  font-family: var(--hr-font-num);
  font-size: 34px;
  font-weight: 600;
  line-height: 1.15;
  color: var(--hr-ink);
}

.stat--accent .stat__value {
  color: var(--hr-accent);
}

.stat__note {
  display: block;
  margin-top: 6px;
  font-size: 11px;
  color: #9aa49f;
}

/* ---------------- 两栏 ---------------- */
.columns {
  display: grid;
  grid-template-columns: 1.25fr 0.75fr;
  gap: 18px;
  animation: rise 0.42s 0.12s ease both;
}

.panel {
  padding: 22px 24px;
  border: 1px solid var(--hr-border);
  border-radius: var(--hr-radius);
  background: var(--hr-surface);
  box-shadow: var(--hr-shadow-sm);
}

.panel__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--hr-border);
}

.panel__head h2 {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.panel__head span {
  font-size: 11px;
  color: var(--hr-muted);
}

.actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 18px;
  margin-top: 8px;
}

.action {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px 10px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.16s ease;
}

.action:hover {
  background: var(--hr-surface-2);
}

.action__index {
  font-family: var(--hr-font-num);
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--hr-accent);
}

.action__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.action__body strong {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--hr-ink);
}

.action__body small {
  font-size: 11px;
  color: var(--hr-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.action__arrow {
  width: 15px;
  height: 15px;
  color: var(--hr-border-strong);
  opacity: 0;
  transform: translateX(-4px);
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.action:hover .action__arrow {
  opacity: 1;
  transform: translateX(0);
  color: var(--hr-primary);
}

/* 账号信息 */
.profile {
  margin-top: 6px;
}

.profile div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 13px 0;
  border-bottom: 1px solid var(--hr-border-lighter, #f1eee6);
}

.profile div:last-child {
  border-bottom: 0;
}

.profile dt {
  font-size: 12px;
  color: var(--hr-muted);
}

.profile dd {
  font-size: 13px;
  font-weight: 500;
  color: var(--hr-ink);
}

.profile dd.mono {
  font-family: var(--hr-font-num);
  letter-spacing: 0.04em;
}

.role-pill {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--hr-primary-soft);
  color: var(--hr-primary-strong);
  font-size: 11.5px;
  font-weight: 600;
}

/* 系统状态 */
.status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 18px 0 4px;
}

.status__left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.status__dot {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  background: #c9c3b6;
  box-shadow: 0 0 0 5px rgba(201, 195, 182, 0.18);
}

.status__dot.is-ok {
  background: #3a8f72;
  box-shadow: 0 0 0 5px rgba(58, 143, 114, 0.16);
}

.status__left strong {
  display: block;
  font-size: 13.5px;
  font-weight: 600;
}

.status__left small {
  display: block;
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--hr-muted);
}

.status__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--hr-border-lighter, #f1eee6);
}

.status__grid div {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.status__grid span {
  font-size: 11px;
  color: var(--hr-muted);
}

.status__grid strong {
  font-family: var(--hr-font-num);
  font-size: 13px;
  font-weight: 500;
  color: var(--hr-ink-soft);
}

/* ---------------- 动画与响应式 ---------------- */
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 1280px) {
  .stat-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 960px) {
  .hero {
    flex-direction: column;
    padding: 26px 24px;
  }

  .hero__panel {
    flex: none;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px 18px;
  }

  .hero__panel-value {
    margin-top: 0;
    font-size: 36px;
  }

  .hero__panel small {
    display: none;
  }

  .hero__panel-link {
    margin-top: 0;
  }

  .columns {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .actions {
    grid-template-columns: 1fr;
  }

  .status {
    flex-direction: column;
    align-items: flex-start;
  }

  .status__grid {
    grid-template-columns: 1fr;
  }
}
</style>
