# PawClaw

PawClaw 是一款面向 ADHD 用户的猫咪陪伴式任务管理 Web App，目标是帮助用户从“想到”顺利过渡到“动手”。

它围绕一个极简闭环设计：语音/文字捕捉想法，AI 快速分类与拆解，按场景推送更容易开始的行动，再用猫咪陪伴和奖励反馈降低启动阻力。

## 项目定位

- `P0 核心闭环`：捕捉输入 -> AI 分类/拆解 -> 场景化执行 -> 回顾与激励
- `目标用户`：容易拖延、启动困难、选择瘫痪的 ADHD 用户
- `演示形态`：纯前端 SPA，本地存储，无后端依赖
- `设备假设`：固定 `390 x 844` iPhone 视口，页面居中展示

## 当前能力

- `Onboarding`：引导问答、猫咪匹配、功能介绍
- `Capture`：语音或文本记录想法/任务
- `AI 分类`：区分 idea / task，并识别 small / large task
- `Task Decompose`：把大任务拆成更易开始的小步骤
- `Home Space`：猫咪陪伴主场景与 3D 家园体验
- `Review`：按天 / 周 / 月回顾完成情况
- `OpenClaw`：可选接入外部 Agent 做较耗时的调研与记忆同步

## 技术栈

- `React 19`
- `Vite 8`
- `TypeScript`
- `Tailwind CSS 4`
- `Zustand`
- `Dexie / IndexedDB`
- `react-speech-recognition`
- `three + @react-three/fiber + @react-three/drei`

## 本地启动

先确保本机 Node.js 版本满足 Vite 8 要求，建议使用 `Node.js 20.19+` 或 `22.12+`。

```bash
npm install
cp .env.example .env
npm run dev
```

默认开发地址通常为 `http://localhost:5173`。

其他常用命令：

```bash
npm run build
npm run preview
npm run lint
```

## 环境变量

`.env.example` 已提供模板：

```env
VITE_AI_BASE_URL=https://api.example.com
VITE_AI_API_KEY=sk-xxxxxxxxxxxxxxxx
VITE_AI_MODEL=qwen-turbo
VITE_OPENCLAW_DEFAULT_URL=https://pawclaw.zeabur.app
```

说明：

- `VITE_AI_BASE_URL`：OpenAI 兼容接口地址
- `VITE_AI_API_KEY`：前端直连模型服务所需密钥
- `VITE_AI_MODEL`：默认使用的模型名
- `VITE_OPENCLAW_DEFAULT_URL`：可选，OpenClaw 默认入口

## 数据与架构

- `纯前端 SPA`：当前没有后端、数据库或账号系统
- `本地持久化`：主要数据保存在 `IndexedDB`，轻量设置使用 `localStorage`
- `AI 调用`：前端直接通过 `fetch` 请求 OpenAI 兼容接口
- `OpenClaw`：支持 WebSocket gateway 和 REST bridge 两种接入方式

## 目录说明

```text
src/
  components/      UI 与各类 overlay
  services/        AI、OpenClaw、onboarding 等服务
  store/           Zustand 状态管理
  db/              Dexie 数据层
  data/            demo seed 与静态数据
  styles/          主题样式
public/
  models/          猫咪 3D 模型与动画
  ui-assets/       音视频资源
reference/         产品与提示词参考资料
```

## 设计与开发约束

- 视觉风格遵循仓库内的 [`STYLE_GUIDE.md`](/e:/Projects/iflow-main/STYLE_GUIDE.md)
- 现阶段优先保证 `P0 演示链路` 跑通，不扩展重型基础设施
- 猫咪资源支持替换，开发阶段可继续用占位或现有素材
- API Key 当前为前端存储方案，演示方便，但生产环境仍需额外安全设计

## 注意事项

- 当前项目内部仍有部分历史命名保留为 `iFlow`，例如包名、局部 key 或注释；对外产品名以 `PawClaw` 为准
- Web Speech API 以 Chromium 演示为主，Firefox 不适合作为主演示环境
- 如果未配置 AI 接口，部分分类与拆解能力无法正常工作

## 许可与状态

这是一个黑客松阶段项目，当前重点是快速验证 ADHD 任务陪伴体验与演示闭环。
