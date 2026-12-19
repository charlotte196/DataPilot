# DataPilot · 智慧城市数据可视化平台

一个面向智慧城市运营场景的一站式中后台前端项目：把城市运行指标、交通拥堵、环境监测、公共设施与城市事件统一汇聚，并提供 **2D 地图、3D 场景、配置化图表、AI 对话助手** 四种数据表达方式。

前端基于 `React 19 + TypeScript + Vite + Ant Design 6`，后端接口通过 Vite 代理转发，登录态采用 JWT 无感刷新方案。

---

## 功能概览

| 模块 | 路由 | 说明 |
| --- | --- | --- |
| 智慧城市运行总览 | `/` | 8 项核心 KPI 卡片、设施分布柱状图、交通拥堵排行、事件类型饼图、最新事件分页表格，支持一键导出城市/事件数据，5 分钟自动刷新 |
| 仪表盘管理 | `/dashboards` | 仪表盘的增删改查与克隆，卡片式列表，支持标题、描述、背景主题配置 |
| 仪表盘详情 | `/dashboards/:id` | 按布局渲染仪表盘内的全部图表 |
| 图表管理 | `/chart` | 图表列表、按仪表盘筛选、图表预览弹窗、删除 |
| 新建 / 编辑图表 | `/chart/add`、`/chart/:id/edit` | 四步向导：选择仪表盘 → 配置数据源与字段 → 选择图表类型 → 预览保存 |
| 地图可视化 | `/map` | 高德地图 2D 视图，城市标记与环境监测两种模式，按 AQI 分级着色并绘制影响半径圆环 |
| 3D 场景 | `/scene` | 基于 Three.js / React Three Fiber 的城市立体场景，按人口、面积、GDP 三种维度切换柱体高度 |
| AI 助手 | `/ai` | SSE 流式对话，支持 Markdown/GFM 渲染、停止生成、清空会话、自定义大模型 API Key |
| 用户管理 | `/user` | 用户列表、新建、编辑、启停用、重置密码、头像上传 |
| 角色权限 | `/role` | 角色增删改查与权限点分配 |
| 个人中心 | `/profile` | 查看账号信息、修改密码、上传头像、退出登录 |
| 登录 / 注册 | `/login`、`/register` | SVG 图形验证码、注册流程 |
| 异常页 | `/403`、`*` | 无权限拦截页与 404 页 |

其他通用能力：

- 亮色 / 暗色主题一键切换，Ant Design、ECharts 图表、侧边栏菜单三套主题同步
- 侧边栏按角色动态过滤，路由级权限守卫，无权限自动跳转 403
- 页面路由全部懒加载 + Suspense 兜底
- 数据导出（Blob 通道，白名单限定可导出接口）

---

## 技术栈

| 分类 | 选型 |
| --- | --- |
| 框架 | React 19、TypeScript 6、Vite 8 |
| UI 组件库 | Ant Design 6、@ant-design/icons |
| 状态管理 | Redux Toolkit + react-redux + redux-persist（登录态持久化） |
| 路由 | react-router-dom 7（createBrowserRouter） |
| 图表 | ECharts 6（自有 `ChartRender` 封装） |
| 地图 | 高德地图 JSAPI 2.0（@amap/amap-jsapi-loader） |
| 3D | three.js、@react-three/fiber、@react-three/drei |
| 请求 | axios（统一拦截器 + JWT 无感刷新） |
| 内容渲染 | react-markdown、remark-gfm、remark-breaks |
| 代码规范 | ESLint 10、typescript-eslint |

---

## 快速开始

### 环境要求

- Node.js `20.19+` 或 `22.12+`（Vite 8 要求）
- npm / pnpm / yarn 任意一种

### 安装依赖

```bash
npm install
```

### 配置环境变量

在项目根目录创建 `.env`（高德地图相关 Key 为必需项）：

```env
# 高德地图 Web 端 JS API Key
VITE_AMAP_KEY=你的高德Key
# 高德地图安全密钥（由 vite 插件注入 index.html）
VITE_AMAP_SAFE=你的安全密钥
```

> 安全密钥通过 `vite.config.ts` 中的 `inject-amap-security` 插件，在构建时替换 `index.html` 里的 `<!-- AMAP_SECURITY -->` 占位符，早于业务代码执行，无需在 `main.tsx` 中重复导入。

### 启动开发环境

```bash
npm run dev
```

默认访问地址：`http://localhost:5173`。所有 `/api` 开头的请求会被代理到后端服务（见 `vite.config.ts` 的 `server.proxy`），本地开发无需处理跨域。

### 构建与预览

```bash
npm run build     # tsc -b + vite build，产物输出到 dist/
npm run preview   # 本地预览构建产物
npm run lint      # ESLint 检查
```

---

## 目录结构

```text
DataPilot/
├─ src/
│  ├─ api/                  # 接口层：按业务域拆分，统一泛型返回类型
│  │  ├─ auth.ts            # 登录、注册、验证码、当前用户
│  │  ├─ users.ts           # 用户管理、头像上传
│  │  ├─ role.ts            # 角色与权限点
│  │  ├─ dataSources.ts     # 数据源、表、字段、数据查询
│  │  ├─ dashBoardList.ts   # 仪表盘增删改查
│  │  ├─ chartList.ts       # 图表增删改查与预览
│  │  └─ dashBoard.ts       # 城市概览、排行、事件、设施等统计接口
│  ├─ components/
│  │  ├─ ChartRender.tsx    # ECharts 通用渲染组件（主题 / 数据 / 尺寸三级 effect）
│  │  └─ Star.tsx           # 登录页背景动效
│  ├─ hooks/
│  │  ├─ useAuth.tsx        # 登录态校验与路由守卫
│  │  └─ useAuthority.tsx   # 权限点判断（ROLE_INFO 映射）
│  ├─ Layout/MainLayout.tsx # 主框架：侧边菜单、面包屑、主题切换、页面级权限守卫
│  ├─ pages/                # 业务页面（DataPilot / DashBoards / Chart / Map / Scene / Ai / User / Role / Profile / Login / Register / Error）
│  ├─ router/index.tsx      # 路由表（全部懒加载）
│  ├─ store/                # Redux Toolkit + persist
│  ├─ types/                # 领域模型与通用响应类型
│  ├─ utils/
│  │  ├─ request.ts         # axios 实例与拦截器（token 注入、无感刷新）
│  │  ├─ chartOptions.ts    # 图表配置构建：语义配置 + 真实数据 → ECharts option
│  │  ├─ downLoad.ts        # Blob 数据导出
│  │  └─ formatTime.ts      # 时间格式化
│  └─ config/amap.ts        # 高德 Key 与安全配置
├─ vite.config.ts           # 别名、代理、高德安全密钥注入插件
└─ index.html
```

---

## 关键设计

### 1. 登录态与请求层（无感刷新）

`utils/request.ts` 中的处理链路：

1. **请求拦截器**：解析 JWT 的 `exp`
   - token 已过期 → 直接登出，不再发出注定失败的刷新请求
   - token 未过期但剩余不足 60 秒 → 先主动刷新换取新 token，再携带新 token 发请求
2. **响应拦截器**：业务接口返回 401 时，用新 token 重试原请求一次；重试后仍 401 或刷新失败则登出
3. **并发去重**：共享同一个 `refreshPromise`，多个请求同时 401 只触发一次刷新
4. **白名单**：仅 `/auth/login`、`/auth/register`、`/auth/captcha`、`/auth/refresh` 跳过鉴权逻辑；`/auth/me` 等其余接口正常携带 token
5. **刷新专用实例**：刷新请求走独立 axios 实例，不挂主拦截器，避免递归触发 401

登录态通过 redux-persist 落盘，刷新浏览器不会丢失登录状态。

### 2. 图表配置化生成

数据库只存储**语义配置**（图表类型、X/Y 字段、标题等），不存完整 ECharts 配置；运行时由 `buildChartOptions(chart, realData)` 结合真实数据动态拼装 `option`：

- 支持 `bar` / `line` / `pie` / `scatter` 四种类型，新增类型只需扩展分支
- 数据按 Y 值降序后截断（饼图 8 条、柱状 10 条、折线 12 条、散点全量），避免扇区重叠与坐标轴拥挤
- 字段名做多级兜底，无数据时返回「暂无数据」占位配置，保证页面不白屏
- 若存储的配置本身已是完整 ECharts 配置（以 `series` 为非空数组判定），则直接透传使用

`ChartRender` 用三个独立 effect 分职责：主题变化时重建实例（ECharts 主题仅在 `init` 生效）、`option` 变化时增量更新、高度变化时 `resize`；同时用 `ResizeObserver` 监听容器尺寸变化，覆盖侧边栏折叠等非窗口缩放场景。

### 3. 权限模型

- **权限点**：「资源 + 操作」粒度，如 `chart:create`、`user:delete`
- **角色到权限点映射**：集中在 `hooks/useAuthority.tsx` 的 `ROLE_INFO`，`super_admin` 持有通配符 `*`
- **菜单可见性**：集中在 `MainLayout.tsx` 的 `ALL_MENUS.roles`，按角色过滤
- **路由守卫**：`MainLayout` 中的 `urlMap` 定义页面所需权限点，校验失败跳转 `/403`
- **按钮级权限**：`hasAuthority` 钩子已预留，可在页面内按需接入

| 角色 | 仪表盘 | 数据管理（仪表盘/图表） | 可视化（地图/3D） | AI 助手 | 系统管理（用户/角色） |
| --- | --- | --- | --- | --- | --- |
| `super_admin` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `admin` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `analyst` | ✅ | ✅ | ✅ | ✅ | ❌ |
| `user` | ✅ | ❌ | ✅ | ✅ | ❌ |

> 前端权限仅负责展示层控制，真实安全边界由后端接口鉴权保障。

### 4. AI 流式对话

- 使用 `fetch` + `ReadableStream` 手写 SSE 解析，累积 buffer 后按行切分，避免跨 chunk 数据丢失
- 每轮请求独立 `AbortController`，发送新消息 / 点击停止 / 组件卸载时统一 `abort()`；`AbortError` 与真实网络错误区分处理
- 被打断的回复保留已生成内容并标记「已停止生成」，半截内容仍进入上下文
- 渲染前统一清洗内部标签（`tool_call`、`ds_safety`、DSML、`json` 围栏参数块等），避免实现细节裸露
- 大模型 Key 未配置时运行在本地智能模式（真实数据库查询 + 规则闲聊）；可在右上角 ⚙️ 配置 `API Key / BaseURL / Model`，保存在 `localStorage` 并通过 `X-AI-KEY` 请求头透传

### 5. 地图与 3D 可视化

- 高德地图实例、Marker、Circle 均存于 `useRef`，重建前统一 `remove()` 清理，卸载时 `destroy()`，避免实例堆积
- 初始化开启 `resizeEnable`，并在挂载后延迟一次手动 `resize()`，规避容器尺寸未稳定导致的白边与坐标偏移
- 3D 场景基于 React Three Fiber，城市柱体高度按所选指标归一化映射，配合环形布局与统计卡片

---

## 后端接口

接口统一以 `/api` 为前缀，由 Vite 开发代理转发（`vite.config.ts` → `server.proxy`）。主要分组：

| 分组 | 路径 | 说明 |
| --- | --- | --- |
| 鉴权 | `/auth/login`、`/auth/register`、`/auth/captcha`、`/auth/me`、`/auth/refresh` | 登录、注册、验证码、当前用户、刷新 token |
| 城市数据 | `/cities`、`/cities/overview`、`/cities/traffic-ranking`、`/cities/event-stats`、`/cities/events`、`/cities/facility-stats`、`/cities/:id/environment` | 概览、排行、事件、设施、环境监测 |
| 数据源 | `/datasources`、`/datasources/:id/tables`、`/datasources/:id/tables/:table/fields`、`/datasources/:id/query` | 数据源、表、字段与数据查询 |
| 仪表盘 | `/dashboards`、`/dashboards/:id`、`/dashboards/:id/clone` | 仪表盘 CRUD 与克隆 |
| 图表 | `/charts`、`/charts/:id`、`/charts/:id/preview` | 图表 CRUD 与预览 |
| 用户 / 角色 | `/users`、`/users/:id/status`、`/users/:id/password`、`/upload/avatar`、`/roles`、`/permissions` | 用户与权限管理 |
| AI | `POST /ai/chat` | SSE 流式对话 |
| 导出 | `/export/cities`、`/export/events`、`/export/traffic` | Blob 文件下载（前端白名单校验） |

统一响应协议：`{ code, message, data }`，分页数据结构为 `{ list, total, page, pageSize }`，均由 `src/types` 中的泛型类型约束。

---

## 常用脚本

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 启动开发服务器（端口 5173） |
| `npm run build` | 类型检查 + 生产构建 |
| `npm run preview` | 预览构建产物 |
| `npm run lint` | ESLint 代码检查 |

---

## 说明

- 项目使用路径别名 `@` 指向 `src`，导入时请统一使用别名
- 图表主题切换依赖「销毁旧实例 + 重新 init」，因为 ECharts 主题只能在初始化时传入
- 新增角色或权限点时，需同步维护 `useAuthority.tsx` 的 `ROLE_INFO` 与 `MainLayout.tsx` 的 `ALL_MENUS.roles`，避免出现「菜单可见但接口 403」的不一致
