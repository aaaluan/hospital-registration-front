import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/LoginView.vue'),
    meta: { title: '登录', public: true }
  },
  {
    path: '/',
    component: () => import('@/views/MainLayout.vue'),
    redirect: '/home',
    children: [
      {
        path: 'home',
        name: 'Home',
        component: () => import('@/views/HomeView.vue'),
        meta: { title: '首页' }
      },
      {
        path: 'dept',
        name: 'Dept',
        component: () => import('@/views/dept/DeptView.vue'),
        // roles：只有这些角色能进，路由守卫里校验
        meta: { title: '科室管理', roles: ['ADMIN'] }
      },
      {
        path: 'title',
        name: 'Title',
        component: () => import('@/views/title/TitleView.vue'),
        meta: { title: '职称管理', roles: ['ADMIN'] }
      },
      {
        path: 'doctor',
        name: 'Doctor',
        component: () => import('@/views/doctor/DoctorView.vue'),
        meta: { title: '医生管理', roles: ['ADMIN'] }
      },
      {
        path: 'schedule',
        name: 'Schedule',
        component: () => import('@/views/schedule/ScheduleView.vue'),
        // 管理员可管理全部排班；医生进入后只能看到自己的排班，且只能查看
        meta: { title: '排班管理', roles: ['ADMIN', 'DOCTOR'] }
      },
      {
        path: 'registration',
        name: 'Registration',
        component: () => import('@/views/registration/RegistrationView.vue'),
        // 管理员、医生、患者都能进；后端会按角色过滤数据
        meta: { title: '挂号管理', roles: ['ADMIN', 'DOCTOR', 'PATIENT'] }
      },
      {
        path: 'user',
        name: 'User',
        component: () => import('@/views/user/UserView.vue'),
        meta: { title: '账号管理', roles: ['ADMIN'] }
      },
      {
        path: 'ai',
        name: 'AiChat',
        component: () => import('@/views/ai/AiChatView.vue'),
        meta: { title: '智能导诊' }
      }
    ]
  },
  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/ForbiddenView.vue'),
    meta: { title: '无权访问', public: true }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { title: '页面不存在', public: true }
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

/**
 * 全局前置守卫。
 *
 * 注意：这里直接读 localStorage，而不是 useUserStore()。
 * 因为守卫可能在 Pinia 安装之前执行，那时调用 store 会报错。
 */
router.beforeEach((to) => {
  const token = localStorage.getItem('satoken')

  // 未登录：除了公开页面，一律去登录页，并记住原地址方便登录后跳回
  if (!token && !to.meta.public) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  // 已登录还去登录页：直接回首页
  if (token && to.path === '/login') {
    return '/home'
  }

  // 角色校验：没权限的页面跳到 403，而不是悄悄回首页
  if (to.meta.roles) {
    const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}')
    if (!to.meta.roles.includes(userInfo.role)) {
      return '/403'
    }
  }
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} - 医院挂号系统` : '医院挂号系统'
})

export default router
