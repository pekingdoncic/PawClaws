<!-- GSD:project-start source:PROJECT.md -->
## Project

**iFlow**

iFlow 是一款面向 ADHD 用户的猫咪陪伴式任务管理 Web App。通过"语音捕捉 → AI 智能分类 → 场景化任务推送 → 猫咪陪伴激励"的闭环，帮助 ADHD 用户降低执行阻力。前台用大模型 API 实现秒级响应（分类、拆解、推荐），后台接入用户自己的 OpenClaw Agent 处理耗时任务（Idea 调研、用户画像）。

**Core Value:** 帮助 ADHD 用户从"想到"顺利过渡到"动手"——通过 AI 自动拆解任务 + 猫咪陪伴激励，消除启动阻力和选择瘫痪。

### Constraints

- **Timeline**: 黑客松 48h，剩余 ~43h — 必须聚焦 P0 核心闭环
- **Tech stack**: React + Vite + TypeScript + Tailwind CSS — 纯前端 SPA
- **Storage**: localStorage / IndexedDB — 无后端，无数据库
- **Viewport**: 固定 390×844px iPhone 尺寸 — 居中展示
- **Cat assets**: 设计师提供，开发先用占位符 — 需要可替换的组件结构
- **AI models**: 通过国内聚合平台调用，OpenAI 兼容格式 — 需处理 API Key 安全（前端存储）
<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->
## Technology Stack

## Recommended Stack
### Core Framework
| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| React | ^19.2.4 | UI framework | 团队已决定；React 19.2 是当前稳定版，Activity API 和 Suspense batching 对性能有帮助 | HIGH |
| Vite | ^8.x | Build tool + dev server | 团队已决定；Vite 8 集成 Rolldown，构建速度提升 7x+，`@vitejs/plugin-react` v6 移除 Babel 依赖，安装更轻量 | HIGH |
| TypeScript | ^5.7 | Type safety | 团队已决定；黑客松赶工时类型系统能有效防止低级错误 | HIGH |
| Tailwind CSS | ^4.1 | Utility-first CSS | 团队已决定；v4 性能提升 5x+，CSS-first 配置（`@theme` 指令），内置 Vite 插件，OKLCH 色彩空间更鲜艳 | HIGH |
### State Management
| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| Zustand | ^5.0.12 | Global state management | ~1KB，API 极简，支持 React 外读写状态（适合 AI 响应回调），20M+ 周下载量，生态成熟。比 Jotai 更适合本项目的集中式数据模型（任务列表、猫咪状态、用户设置） | HIGH |
### Storage (Local-Only)
| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| Dexie.js | ^4.4.2 | IndexedDB wrapper（主存储） | 结构化查询能力强，内置 schema versioning，`useLiveQuery` React Hook 实现响应式数据绑定，100K+ 项目使用。任务数据需要按场景/状态/时间查询，Dexie 的查询 API 远胜 localStorage | HIGH |
| dexie-react-hooks | ^4.2.0 | React hooks for Dexie | `useLiveQuery` 自动监听 IndexedDB 变更并触发组件重渲染，无需手动订阅 | HIGH |
| localStorage | (native) | 轻量配置存储 | 用于存储用户设置、API Key、OpenClaw endpoint 等小型键值数据。不需要 IndexedDB 的查询能力 | HIGH |
### Animation
| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| lottie-react | ^2.4.1 | Lottie 动画播放 | 设计师用 After Effects 制作猫咪动画导出 Lottie JSON 是最标准的工作流。lottie-react 封装 lottie-web，API 简洁，1.6M+ 周下载量 | MEDIUM |
| CSS Animations | (native) | 简单 micro-interactions | 小鱼干飘落、进度条动效、气泡弹出等简单动画用 CSS + Tailwind `animate-*` 即可，无需额外库 | HIGH |
### Voice Input
| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| Web Speech API | (native) | 语音识别 | 项目已决定使用 Web Speech API。原生 API，零依赖，Chrome/Chromium 支持良好。演示场景固定为 Chrome，无需跨浏览器 polyfill | HIGH |
| react-speech-recognition | ^3.10.0 | React wrapper | 封装 Web Speech API 为 React Hook（`useSpeechRecognition`），提供 `transcript`、`listening`、`browserSupportsSpeechRecognition` 等状态，开发效率高 | MEDIUM |
### AI Integration
| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| Native fetch | (native) | API 调用 | OpenAI 兼容格式的 Chat Completions API 极其简单（POST + JSON），不需要 SDK 的抽象层。自己封装一个 ~50 行的 `callAI()` 函数即可处理普通请求和 streaming | HIGH |
### Routing
| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| React Router | ^7.14.0 | Client-side routing | v7 是当前稳定版，从 v6 升级无 breaking changes，SPA 模式下开箱即用。iFlow 的蒙版/覆盖层设计可能不需要传统路由，但保留基础路由能力（首页/设置/回顾）有利于演示和未来扩展 | MEDIUM |
### Development Tools
| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| ESLint | ^9.x | Code linting | Vite 8 脚手架内置配置，flat config 格式 | HIGH |
| Prettier | ^3.x | Code formatting | 团队一致性，与 ESLint 集成 | HIGH |
| Vitest | ^3.x | Unit testing | 与 Vite 共享配置，零额外设置。黑客松可能没时间写测试，但配好不浪费时间 | LOW（优先级低） |
## Alternatives Considered
| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| State | Zustand | Jotai | 原子模型对 iFlow 的集中式数据不如 store 模式直观 |
| State | Zustand | Redux Toolkit | 黑客松不需要 boilerplate 和中间件体系 |
| State | Zustand | React Context | 复杂状态下性能差（全树重渲染），且 API 不如 Zustand 简洁 |
| Storage | Dexie.js | idb-keyval | 无结构化查询能力，任务管理需要按条件筛选 |
| Storage | Dexie.js | LocalForage | 多后端 fallback 已过时，增加不必要的复杂度 |
| Animation | lottie-react | Rive | WASM 运行时过重，设计师工作流不兼容 |
| Animation | lottie-react | dotlottie-react | 0.x 版本不够稳定，黑客松优先可靠性 |
| Animation | lottie-react | Framer Motion | 适合 React 过渡动画，但不适合播放设计师制作的角色动画 |
| AI Client | Native fetch | openai SDK | 过重，且国内聚合平台可能有兼容性差异 |
| AI Client | Native fetch | openai-fetch | 多一个依赖，fetch 封装本身只需 50 行 |
| Voice | react-speech-recognition | 原生 Web Speech API | 手动管理生命周期 boilerplate 多，黑客松场景不值得 |
| Routing | React Router v7 | TanStack Router | 功能更强但学习成本高，iFlow 路由需求简单 |
| Routing | React Router v7 | 无路由（Zustand 管理视图） | 可行但失去 URL 状态，不利于演示跳转 |
## Installation
# 项目脚手架
# Core dependencies
# TypeScript types (react-speech-recognition 没有内置类型)
# Tailwind CSS v4 (Vite 插件模式)
# Dev dependencies
## Version Compatibility Matrix
| Package | Required Node.js | Required React | Notes |
|---------|-----------------|----------------|-------|
| Vite 8 | >=20.19 or >=22.12 | - | 需要 Node.js 支持 `require(esm)` |
| React 19.2 | >=18 | - | |
| Tailwind CSS 4 | >=20 | - | 依赖 `@property`、`color-mix()` 等现代 CSS |
| Zustand 5 | - | >=18 | |
| Dexie 4 | - | - | 浏览器需支持 IndexedDB 2.0 |
| React Router 7 | - | >=18 | |
## Browser Compatibility
| Feature | Chrome | Safari | Firefox | Notes |
|---------|--------|--------|---------|-------|
| Web Speech API | Full | Partial (iOS 17+) | No | 演示固定用 Chrome，无需担心 |
| IndexedDB 2.0 | Full | 16.4+ | Full | |
| CSS @property | 111+ | 16.4+ | 128+ | Tailwind v4 依赖 |
| color-mix() | 111+ | 16.4+ | 113+ | Tailwind v4 依赖 |
## Sources
- [Vite 8.0 Release](https://vite.dev/blog/announcing-vite8) - Vite 8 features, Rolldown integration
- [Tailwind CSS v4.0](https://tailwindcss.com/blog/tailwindcss-v4) - v4 features, CSS-first config
- [React 19.2](https://react.dev/blog/2025/10/01/react-19-2) - Activity API, Performance Tracks
- [Zustand npm](https://www.npmjs.com/package/zustand) - v5.0.12, 20M+ weekly downloads
- [Dexie.js](https://dexie.org/) - v4.4.2, IndexedDB wrapper
- [lottie-react npm](https://www.npmjs.com/package/lottie-react) - v2.4.1
- [react-speech-recognition npm](https://www.npmjs.com/package/react-speech-recognition) - Web Speech API React wrapper
- [React Router v7](https://reactrouter.com/) - v7.14.0
- [Rive vs Lottie Comparison](https://dev.to/uianimation/rive-vs-lottie-which-animation-tool-should-you-use-in-2025-p4m)
- [Zustand vs Jotai 2025](https://dev.to/hijazi313/state-management-in-2025-when-to-use-context-redux-zustand-or-jotai-2d2k)
- [MDN Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd:quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd:debug` for investigation and bug fixing
- `/gsd:execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd:profile-user` to generate your developer profile.
> This section is managed by `generate-Codex-profile` -- do not edit manually.
<!-- GSD:profile-end -->
