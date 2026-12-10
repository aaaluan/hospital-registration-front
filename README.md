# hospital-registration-front

医院挂号系统前端：Vue 3 + Vite + Pinia + Element Plus，覆盖登录、数据看板、科室/职称/医生/排班/挂号/账号管理、智能导诊与个人中心。

## 界面预览

| 首页数据看板 | 科室管理 |
| --- | --- |
| ![首页](docs/home.png) | ![科室管理](docs/dept.png) |

| 挂号管理 | 排班管理 |
| --- | --- |
| ![挂号管理](docs/registration.png) | ![排班管理](docs/schedule.png) |

## 技术栈

| 类别 | 选型 |
| --- | --- |
| 构建工具 | Vite 8 |
| 框架 | Vue 3（`<script setup>`） |
| UI | Element Plus（按需自动引入 + 自定义主题） |
| 路由 | Vue Router 5（登录守卫 + 角色守卫） |
| 状态管理 | Pinia |
| 请求 | Axios（统一拦截器 + 自动携带 token） |

## 页面与权限

| 路由 | 页面 | 可见角色 | 说明 |
| --- | --- | --- | --- |
| `/login` | 登录 | 公开 | 演示账号一键填入，登录后按 `redirect` 跳回 |
| `/home` | 首页 | 全部 | 数据看板、快捷入口、账号信息、健康检查 |
| `/dept` | 科室管理 | ADMIN | 增删改查、启停 |
| `/title` | 职称管理 | ADMIN | 增删改查、启停、挂号费 |
| `/doctor` | 医生管理 | ADMIN | 增删改查、启停 |
| `/schedule` | 排班管理 | ADMIN / DOCTOR | 管理员可增删改停诊；医生只读自己的排班 |
| `/registration` | 挂号管理 | ADMIN / DOCTOR / PATIENT | 锁号 → 确认 → 取消；后端按角色过滤数据 |
| `/user` | 账号管理 | ADMIN | 开通账号、启停、重置密码 |
| `/ai` | 智能导诊 | 全部 | AI 对话、清空会话 |
| `/403` | 无权访问 | 公开 | 角色不匹配时跳转 |
| `/:pathMatch(.*)*` | 404 | 公开 | 未匹配路由 |

角色不匹配时路由守卫跳 `/403`；左侧菜单按角色自动过滤。

## 设计系统

- **方向**：临床编辑风（Clinical Editorial）——暖纸色背景、松柏绿主色、陶土色强调、宋体标题。
- **设计令牌**：统一在 [`src/styles/theme.css`](src/styles/theme.css) 中维护，同时覆盖 Element Plus 的 CSS 变量，按钮、表格、表单、弹窗、分页全部跟随主题。
- **字体**：正文 `HarmonyOS Sans SC / PingFang SC / Microsoft YaHei`，标题 `Noto Serif SC / Songti SC`，数字 `Bahnschrift`，兼顾 Windows 与 macOS。
- **布局**：深色侧边栏 + 半透明吸顶栏 + 暖色内容区，三级层次（侧栏 / 顶栏 / 内容）。
- **响应式**：≤960px 侧边栏改为抽屉式，≤720px 统计卡片两列、快捷入口单列。
- **动效**：页面切换淡入、统计卡片错峰上浮、悬停微交互，全部遵循 `prefers-reduced-motion`。

## 目录结构

```
src
├── api            # 按模块拆分的接口函数，统一走 request.js
├── router         # 路由表 + 登录/角色守卫
├── stores         # Pinia：user（登录态）、app
├── styles         # index.css（基础样式）+ theme.css（设计系统）
├── utils          # 时间、金额格式化
└── views
    ├── LoginView.vue
    ├── MainLayout.vue      # 侧边栏 + 顶栏 + 修改密码
    ├── HomeView.vue        # 数据看板
    ├── ForbiddenView.vue
    ├── NotFoundView.vue
    ├── dept/ title/ doctor/ schedule/ registration/ user/ ai/
```

## 本地启动

环境要求：Node.js ≥ 20.19。

```bash
npm install
npm run dev
```

打开 <http://localhost:5173>。开发服务器已把 `/api` 代理到 `http://127.0.0.1:8080`，需要先启动后端。

## 演示账号

| 用户名 | 密码 | 角色 | 说明 |
| --- | --- | --- | --- |
| `admin` | `admin123` | 管理员 | 全部功能 |
| `doctor2` | `doctor123` | 医生 | 只能看自己的排班和挂号单 |
| `patient2` | `patient123` | 患者 | 只能给自己挂号、查看自己的挂号单 |

登录页支持点击演示账号自动填入。更多账号见后端 `sql/init.sql`。

## 与后端的约定

- 请求头携带 token：`satoken: {token}`（不是 `Authorization`）。
- 后端 HTTP 状态码固定 200，业务结果看响应体 `code`：
  - `200`：直接返回 `data`
  - `401`：清除本地登录态并跳转登录页
  - `403`：提示“没有操作权限”
  - 其它：统一弹出错误提示
- Element Plus 通过 `ElConfigProvider` 设置为中文，分页、日期等组件不再出现英文。
- 如需指向其它后端地址，设置 `VITE_API_BASE_URL`（写在 `.env.local`，已被 `.gitignore` 排除）。

## 面试可讲的技术点

- **角色化路由**：`meta.roles` + 全局守卫，菜单和路由双重过滤，越权跳 403。
- **请求层统一治理**：Axios 拦截器统一注入 token、解包 `Result`、处理 401/403，业务页面不写重复错误提示。
- **数据看板**：首页一次请求拿到 6 项指标，统计口径由后端按角色收口，前端只负责展示。
- **医生只读排班**：前端隐藏写操作按钮，后端强制覆盖 `doctorId` 查询条件，权限不依赖前端。
- **锁号交互**：锁号后 10 分钟内确认，超时由后端定时任务释放；前端明确提示号序和过期时间。
- **设计系统落地**：用 CSS 变量统一换肤，避免逐页改样式；Element Plus 组件与自定义布局保持同一套色板、圆角、阴影和字体。
- **响应式与可访问性**：移动端抽屉式导航、键盘可操作的按钮、`prefers-reduced-motion` 降级。

## 构建与预览

```bash
npm run build
npm run preview
```

构建产物在 `dist/`，可交给 Nginx 托管，`/api` 反向代理到后端 8080。
