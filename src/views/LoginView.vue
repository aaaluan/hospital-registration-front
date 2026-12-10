<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import { login } from '@/api/auth'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const formRef = ref()
const loading = ref(false)

const form = reactive({
  username: 'admin',
  password: ''
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const demoAccounts = [
  { label: '管理员', username: 'admin', password: 'admin123', desc: '全院数据与配置' },
  { label: '医生', username: 'doctor2', password: 'doctor123', desc: '只读自己的排班与挂号' },
  { label: '患者', username: 'patient2', password: 'patient123', desc: '在线挂号与个人记录' }
]

function fillAccount(account) {
  form.username = account.username
  form.password = account.password
  formRef.value?.clearValidate()
}

async function handleLogin() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    const data = await login(form)
    userStore.setLogin(data)
    ElMessage.success('登录成功')
    router.replace(route.query.redirect || '/home')
  } catch (e) {
    // 错误提示已由 request 拦截器统一弹出
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login">
    <section class="login__story">
      <div class="story__grid" aria-hidden="true"></div>

      <div class="brand">
        <span class="brand__mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
          </svg>
        </span>
        <span class="brand__text">
          仁安医院
          <small>挂号管理系统</small>
        </span>
      </div>

      <div class="story__copy">
        <h1>让每一次就诊，<br />都从从容开始。</h1>
        <p>
          从科室、排班到号源与挂号，一套清晰的工作流，
          让医护与患者都少等一步。
        </p>
      </div>
    </section>

    <section class="login__panel">
      <div class="login__form">
        <h2>登录工作台</h2>
        <p class="login__sub">使用医院统一账号进入系统</p>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          @keyup.enter="handleLogin"
        >
          <el-form-item label="用户名" prop="username">
            <el-input v-model="form.username" placeholder="请输入用户名" size="large" clearable />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              placeholder="请输入密码"
              size="large"
              show-password
            />
          </el-form-item>
          <el-button
            type="primary"
            size="large"
            class="login__submit"
            :loading="loading"
            @click="handleLogin"
          >
            进入系统
          </el-button>
        </el-form>

        <div class="demo">
          <div class="demo__head">
            <span>演示账号</span>
            <small>点击自动填入</small>
          </div>
          <button
            v-for="account in demoAccounts"
            :key="account.username"
            type="button"
            class="demo__item"
            @click="fillAccount(account)"
          >
            <span class="demo__role">{{ account.label }}</span>
            <span class="demo__credential">
              <code>{{ account.username }}</code>
              <i>/</i>
              <code>{{ account.password }}</code>
            </span>
            <span class="demo__desc">{{ account.desc }}</span>
          </button>
        </div>
      </div>

      <p class="login__footer">© 2026 仁安医院 · 挂号管理系统</p>
    </section>
  </div>
</template>

<style scoped>
.login {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1.12fr 0.88fr;
  background: var(--hr-bg);
}

/* ---------------- 左侧品牌区 ---------------- */
.login__story {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 56px clamp(40px, 6vw, 96px) 44px;
  color: #f2efe6;
  background:
    radial-gradient(120% 90% at 12% 0%, rgba(58, 143, 114, 0.36) 0%, transparent 55%),
    radial-gradient(90% 70% at 100% 100%, rgba(217, 119, 69, 0.2) 0%, transparent 55%),
    linear-gradient(150deg, #0c2a24 0%, #103b31 58%, #0a231e 100%);
  overflow: hidden;
}

.story__grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
  background-size: 56px 56px;
  mask-image: radial-gradient(85% 70% at 30% 20%, #000 20%, transparent 80%);
  pointer-events: none;
}

.brand {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 14px;
  z-index: 1;
}

.brand__mark {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.08);
  color: #cfe3dd;
}

.brand__mark svg {
  width: 22px;
  height: 22px;
}

.brand__text {
  display: flex;
  flex-direction: column;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 0.06em;
}

.brand__text small {
  margin-top: 3px;
  font-size: 11px;
  font-weight: 400;
  letter-spacing: 0.18em;
  color: rgba(242, 239, 230, 0.62);
}

.story__copy {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  max-width: 560px;
  padding-bottom: 6vh;
}

.story__copy h1 {
  font-family: var(--hr-font-display);
  font-size: clamp(36px, 4.1vw, 56px);
  font-weight: 600;
  line-height: 1.32;
  letter-spacing: 0.02em;
}

.story__copy p {
  margin-top: 22px;
  max-width: 420px;
  font-size: 15px;
  line-height: 1.9;
  color: rgba(242, 239, 230, 0.72);
}

/* ---------------- 右侧表单区 ---------------- */
.login__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 56px clamp(28px, 5vw, 76px);
  background:
    radial-gradient(70% 50% at 100% 0%, rgba(15, 107, 87, 0.08) 0%, transparent 60%),
    var(--hr-bg);
}

.login__form {
  width: min(400px, 100%);
  margin: 0 auto;
}

.login__form h2 {
  font-family: var(--hr-font-display);
  font-size: clamp(30px, 3vw, 38px);
  font-weight: 600;
  letter-spacing: 0.03em;
  color: var(--hr-ink);
}

.login__sub {
  margin-top: 10px;
  margin-bottom: 32px;
  font-size: 13.5px;
  color: var(--hr-muted);
}

.login__submit {
  width: 100%;
  height: 46px;
  margin-top: 4px;
  font-size: 15px;
  letter-spacing: 0.08em;
}

/* 演示账号 */
.demo {
  margin-top: 34px;
  padding-top: 24px;
  border-top: 1px solid var(--hr-border);
}

.demo__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 12px;
}

.demo__head span {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: var(--hr-ink-soft);
}

.demo__head small {
  font-size: 11.5px;
  color: var(--hr-muted);
}

.demo__item {
  width: 100%;
  display: grid;
  grid-template-columns: 52px 1fr auto;
  align-items: center;
  gap: 10px;
  padding: 11px 13px;
  border: 1px solid var(--hr-border);
  border-radius: 11px;
  background: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  text-align: left;
  transition: border-color 0.16s ease, background-color 0.16s ease, transform 0.16s ease;
}

.demo__item + .demo__item {
  margin-top: 8px;
}

.demo__item:hover {
  border-color: var(--hr-primary);
  background: #fff;
  transform: translateY(-1px);
}

.demo__role {
  font-size: 12px;
  font-weight: 600;
  color: var(--hr-primary);
}

.demo__credential {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--hr-ink-soft);
}

.demo__credential code {
  font-family: var(--hr-font-num);
  font-size: 12.5px;
  letter-spacing: 0.02em;
}

.demo__credential i {
  font-style: normal;
  color: var(--hr-border-strong);
}

.demo__desc {
  font-size: 11.5px;
  color: var(--hr-muted);
  white-space: nowrap;
}

.login__footer {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 22px;
  text-align: center;
  font-size: 11.5px;
  letter-spacing: 0.04em;
  color: #9aa49f;
}

/* ---------------- 响应式 ---------------- */
@media (max-width: 1020px) {
  .login {
    grid-template-columns: 1fr;
  }

  .login__story {
    padding: 36px 28px 34px;
  }

  .story__copy {
    margin-top: 34px;
  }

  .story__copy h1 {
    font-size: 32px;
  }

  .story__copy p {
    margin-top: 14px;
    font-size: 13.5px;
  }

  .login__panel {
    padding: 40px 24px 64px;
  }
}

@media (max-width: 520px) {
  .demo__item {
    grid-template-columns: 48px 1fr;
  }

  .demo__desc {
    display: none;
  }
}
</style>
