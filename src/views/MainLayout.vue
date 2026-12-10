<script setup>
import { computed, nextTick, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import { changePassword, logout } from '@/api/auth'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

/**
 * 菜单按业务分组。
 * roles 不写表示所有角色可见；写了就只有对应角色能看到。
 * 新增模块时：这里加一项 + router/index.js 加一条路由。
 */
const menuGroups = [
  {
    title: '概览',
    items: [{ path: '/home', title: '首页' }]
  },
  {
    title: '业务管理',
    items: [
      { path: '/dept', title: '科室管理', roles: ['ADMIN'] },
      { path: '/title', title: '职称管理', roles: ['ADMIN'] },
      { path: '/doctor', title: '医生管理', roles: ['ADMIN'] },
      { path: '/schedule', title: '排班管理', roles: ['ADMIN', 'DOCTOR'] },
      { path: '/registration', title: '挂号管理', roles: ['ADMIN', 'DOCTOR', 'PATIENT'] }
    ]
  },
  {
    title: '系统',
    items: [
      { path: '/user', title: '账号管理', roles: ['ADMIN'] },
      { path: '/ai', title: '智能导诊' }
    ]
  }
]

const groups = computed(() =>
  menuGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => !item.roles || item.roles.includes(userStore.userInfo?.role)
      )
    }))
    .filter((group) => group.items.length)
)

const roleText = computed(() => {
  const map = { ADMIN: '管理员', DOCTOR: '医生', PATIENT: '患者' }
  return map[userStore.userInfo?.role] || '未知角色'
})

const initials = computed(() => (userStore.displayName || 'U').slice(0, 1))

const today = new Intl.DateTimeFormat('zh-CN', {
  month: 'long',
  day: 'numeric',
  weekday: 'long'
}).format(new Date())

const mobileOpen = ref(false)

function go(path) {
  mobileOpen.value = false
  if (route.path !== path) {
    router.push(path)
  }
}

async function handleLogout() {
  try {
    await logout()
  } catch (e) {
    // 后端注销失败也要清本地状态，不能把人卡在登录态
  }
  userStore.clear()
  ElMessage.success('已退出登录')
  router.replace('/login')
}

/* ---------------- 修改密码 ---------------- */
const pwdVisible = ref(false)
const pwdSubmitting = ref(false)
const pwdFormRef = ref()

const pwdForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

function validateConfirm(rule, value, callback) {
  if (value !== pwdForm.newPassword) {
    callback(new Error('两次输入的新密码不一致'))
  } else {
    callback()
  }
}

const pwdRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 32, message: '新密码长度必须在 6~32 位之间', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    { validator: validateConfirm, trigger: 'blur' }
  ]
}

function openChangePassword() {
  Object.assign(pwdForm, { oldPassword: '', newPassword: '', confirmPassword: '' })
  pwdVisible.value = true
  nextTick(() => pwdFormRef.value?.clearValidate())
}

async function submitChangePassword() {
  const valid = await pwdFormRef.value.validate().catch(() => false)
  if (!valid) return

  pwdSubmitting.value = true
  try {
    await changePassword({
      oldPassword: pwdForm.oldPassword,
      newPassword: pwdForm.newPassword
    })
    pwdVisible.value = false
    ElMessage.success('密码修改成功，下次登录请使用新密码')
  } finally {
    pwdSubmitting.value = false
  }
}
</script>

<template>
  <div class="shell">
    <aside class="sidebar" :class="{ 'is-open': mobileOpen }">
      <router-link to="/home" class="brand" @click="mobileOpen = false">
        <span class="brand__mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
          </svg>
        </span>
        <span class="brand__text">
          仁安医院
          <small>挂号管理系统</small>
        </span>
      </router-link>

      <nav class="nav">
        <div v-for="group in groups" :key="group.title" class="nav__group">
          <p class="nav__label">{{ group.title }}</p>
          <button
            v-for="item in group.items"
            :key="item.path"
            type="button"
            class="nav__item"
            :class="{ 'is-active': route.path === item.path }"
            @click="go(item.path)"
          >
            <span class="nav__dot" aria-hidden="true"></span>
            <span class="nav__text">{{ item.title }}</span>
            <svg class="nav__arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </div>
      </nav>

      <div class="sidebar__foot">
        <p>仁安医院 · v1.0</p>
        <small>数据按当前角色权限展示</small>
      </div>
    </aside>

    <div v-if="mobileOpen" class="mask" @click="mobileOpen = false"></div>

    <div class="main">
      <header class="topbar">
        <div class="topbar__left">
          <button class="menu-btn" type="button" aria-label="打开菜单" @click="mobileOpen = true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
            </svg>
          </button>
          <div>
            <p class="crumb">{{ roleText }} / {{ route.meta.title }}</p>
            <h1 class="topbar__title">{{ route.meta.title }}</h1>
          </div>
        </div>

        <div class="topbar__right">
          <span class="topbar__date">{{ today }}</span>
          <el-dropdown trigger="click">
            <button class="user" type="button">
              <span class="user__avatar">{{ initials }}</span>
              <span class="user__meta">
                <strong>{{ userStore.displayName }}</strong>
                <small>{{ roleText }}</small>
              </span>
              <svg class="user__chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="openChangePassword">修改密码</el-dropdown-item>
                <el-dropdown-item divided @click="handleLogout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <main class="content">
        <router-view v-slot="{ Component }">
          <transition name="page" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>

    <!-- 修改密码 -->
    <el-dialog v-model="pwdVisible" title="修改密码" width="420px" destroy-on-close>
      <el-form ref="pwdFormRef" :model="pwdForm" :rules="pwdRules" label-width="90px">
        <el-form-item label="原密码" prop="oldPassword">
          <el-input v-model="pwdForm.oldPassword" type="password" show-password placeholder="请输入原密码" />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="pwdForm.newPassword" type="password" show-password placeholder="6~32 位" />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input v-model="pwdForm.confirmPassword" type="password" show-password placeholder="请再次输入新密码" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="pwdVisible = false">取消</el-button>
        <el-button type="primary" :loading="pwdSubmitting" @click="submitChangePassword">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.shell {
  display: flex;
  min-height: 100vh;
  background: var(--hr-bg);
}

/* ---------------- 侧边栏 ---------------- */
.sidebar {
  position: sticky;
  top: 0;
  flex: 0 0 248px;
  width: 248px;
  height: 100vh;
  display: flex;
  flex-direction: column;
  padding: 24px 16px 18px;
  color: #f2efe6;
  background:
    radial-gradient(100% 60% at 0% 0%, rgba(58, 143, 114, 0.28) 0%, transparent 60%),
    linear-gradient(165deg, #0c2a24 0%, #103b31 62%, #0a231e 100%);
  overflow: hidden;
}

.sidebar::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.035) 1px, transparent 1px);
  background-size: 44px 44px;
  mask-image: radial-gradient(80% 60% at 20% 10%, #000 10%, transparent 85%);
  pointer-events: none;
}

.brand {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 8px 22px;
}

.brand__mark {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 11px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.08);
  color: #cfe3dd;
}

.brand__mark svg {
  width: 20px;
  height: 20px;
}

.brand__text {
  display: flex;
  flex-direction: column;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.06em;
}

.brand__text small {
  margin-top: 3px;
  font-size: 10px;
  font-weight: 400;
  letter-spacing: 0.16em;
  color: rgba(242, 239, 230, 0.55);
}

.nav {
  position: relative;
  z-index: 1;
  flex: 1;
  overflow-y: auto;
}

.nav::-webkit-scrollbar {
  width: 0;
}

.nav__group + .nav__group {
  margin-top: 6px;
}

.nav__label {
  margin: 20px 12px 8px;
  font-size: 10.5px;
  font-weight: 500;
  letter-spacing: 0.18em;
  color: rgba(242, 239, 230, 0.34);
}

.nav__item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: rgba(242, 239, 230, 0.72);
  font-size: 13.5px;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease, transform 0.16s ease;
}

.nav__item:hover {
  background: rgba(255, 255, 255, 0.06);
  color: #ffffff;
}

.nav__item.is-active {
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
}

.nav__dot {
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: rgba(242, 239, 230, 0.3);
  transition: background-color 0.16s ease, box-shadow 0.16s ease;
}

.nav__item.is-active .nav__dot {
  background: #e8b48f;
  box-shadow: 0 0 0 4px rgba(232, 180, 143, 0.16);
}

.nav__text {
  flex: 1;
}

.nav__arrow {
  width: 14px;
  height: 14px;
  opacity: 0;
  transform: translateX(-4px);
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.nav__item:hover .nav__arrow,
.nav__item.is-active .nav__arrow {
  opacity: 0.7;
  transform: translateX(0);
}

.sidebar__foot {
  position: relative;
  z-index: 1;
  padding: 16px 12px 0;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.sidebar__foot p {
  font-size: 11.5px;
  color: rgba(242, 239, 230, 0.55);
}

.sidebar__foot small {
  display: block;
  margin-top: 4px;
  font-size: 10.5px;
  color: rgba(242, 239, 230, 0.32);
}

/* ---------------- 主区域 ---------------- */
.main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  height: 78px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 0 clamp(18px, 2.4vw, 34px);
  background: rgba(243, 241, 234, 0.86);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--hr-border);
}

.topbar__left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.crumb {
  font-size: 10.5px;
  font-weight: 500;
  letter-spacing: 0.14em;
  color: var(--hr-muted);
  text-transform: uppercase;
}

.topbar__title {
  margin-top: 3px;
  font-family: var(--hr-font-display);
  font-size: 23px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--hr-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.menu-btn {
  display: none;
  width: 38px;
  height: 38px;
  place-items: center;
  border: 1px solid var(--hr-border);
  border-radius: 10px;
  background: #fff;
  color: var(--hr-ink);
  cursor: pointer;
}

.menu-btn svg {
  width: 19px;
  height: 19px;
}

.topbar__right {
  display: flex;
  align-items: center;
  gap: 18px;
}

.topbar__date {
  font-size: 12.5px;
  letter-spacing: 0.04em;
  color: var(--hr-muted);
}

.user {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 5px 10px 5px 5px;
  border: 1px solid var(--hr-border);
  border-radius: 999px;
  background: #fff;
  cursor: pointer;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.user:hover {
  border-color: var(--hr-primary);
  box-shadow: 0 8px 18px -14px rgba(15, 107, 87, 0.6);
}

.user__avatar {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 999px;
  background: var(--hr-primary-soft);
  color: var(--hr-primary-strong);
  font-size: 14px;
  font-weight: 600;
}

.user__meta {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  line-height: 1.25;
}

.user__meta strong {
  font-size: 13px;
  font-weight: 600;
  color: var(--hr-ink);
}

.user__meta small {
  font-size: 10.5px;
  color: var(--hr-muted);
}

.user__chevron {
  width: 14px;
  height: 14px;
  color: var(--hr-muted);
}

.content {
  flex: 1;
  width: 100%;
  padding: 26px clamp(18px, 2.4vw, 34px) 46px;
}

.mask {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(10, 32, 26, 0.44);
  backdrop-filter: blur(2px);
}

/* ---------------- 响应式 ---------------- */
@media (max-width: 960px) {
  .sidebar {
    position: fixed;
    left: 0;
    top: 0;
    z-index: 60;
    transform: translateX(-100%);
    transition: transform 0.22s ease;
    box-shadow: 30px 0 60px -40px rgba(0, 0, 0, 0.7);
  }

  .sidebar.is-open {
    transform: translateX(0);
  }

  .menu-btn {
    display: grid;
  }

  .topbar {
    height: 70px;
    padding: 0 16px;
  }

  .topbar__date {
    display: none;
  }

  .topbar__title {
    font-size: 20px;
  }

  .content {
    padding: 18px 14px 36px;
  }
}

@media (max-width: 520px) {
  .user__meta {
    display: none;
  }

  .user {
    padding: 5px;
  }
}
</style>
