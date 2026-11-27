# hospital-registration-front

医院挂号系统 - 前端工程。当前为可运行的占位首页，用于后续迭代挂号业务页面。

## 技术栈

| 类别 | 选型 |
| --- | --- |
| 构建工具 | Vite 8 |
| 框架 | Vue 3（`<script setup>` 组合式 API） |
| UI 组件库 | Element Plus（按需自动引入） |
| 路由 | Vue Router 5 |
| 状态管理 | Pinia 4 |
| 请求库 | Axios（统一封装 + 拦截器） |

## 目录结构

```
hospital-registration-front
├── index.html
├── package.json
├── vite.config.js          # 别名、Element Plus 按需引入、/api 代理
├── .gitignore
└── src
    ├── main.js             # 应用入口：注册 Pinia、Router
    ├── App.vue             # 根组件
    ├── api
    │   ├── request.js      # axios 实例：请求/响应拦截、统一解包 Result
    │   └── health.js       # 健康检查接口
    ├── router
    │   └── index.js        # 路由表
    ├── stores
    │   └── app.js          # 全局状态（占位）
    ├── styles
    │   └── index.css       # 全局基础样式
    └── views
        └── HomeView.vue    # 占位首页
```

## 本地启动

环境要求：Node.js ≥ 20.19（推荐 22 / 24）。

```bash
npm install
npm run dev
```

打开 <http://localhost:5173>。

打包与预览：

```bash
npm run build
npm run preview
```

## 与后端的联调约定

- 开发环境下 `vite.config.js` 已把 `/api` 代理到 `http://127.0.0.1:8080`，前端代码里无需写完整域名。
- 后端统一返回 `{ code, message, data, timestamp }`，`src/api/request.js` 的响应拦截器已统一处理：
  - `code === 200` 时直接返回 `data`
  - 其它情况弹出错误提示并 reject
- 如需指向其它后端地址，设置环境变量 `VITE_API_BASE_URL`（写在 `.env.local`，该文件已被 `.gitignore` 排除）。

## 开发约定

- 页面放 `src/views`，可复用组件放 `src/components`
- 接口按业务模块拆分到 `src/api` 下，每个函数只负责一个请求
- 全局状态放 `src/stores`，按模块命名
- 路径统一使用 `@` 别名指向 `src`
