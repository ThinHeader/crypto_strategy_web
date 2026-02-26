# Crypto Strategy 前端

一个基于 React + Vite + TypeScript + Ant Design 的数字货币消息面策略前端。支持关键词驱动的实时新闻流、账户与持仓概览、行情查看、脚本策略执行与系统配置等功能。暗色主题、右侧可调整宽度的实时新闻面板，适合交易监控场景。

## 界面预览

![界面预览](public/assets/screenshot.png)

## 功能一览

- 左侧导航
  - 币种管理：维护交易币种、关键词、忽略词与交易黑名单。
  - 关键词管理：维护新闻/交易关键词与止盈策略，内置“匹配测试/新闻测试”。
  - 脚本策略：包含脚本策略列表、脚本执行器与“函数参考”，通过后端执行 Rhai 脚本。
  - 市场行情：查看 K 线与价格标签，集成下单按钮（Binance/Bybit）。
  - 订单/持仓：账户概览、现货/合约持仓信息与同步操作。
  - 配置管理：交易相关参数与系统级开关配置。
- 右侧“实时新闻”面板
  - 通过 WebSocket 订阅 `/ws` 获取新闻流，支持来源标记与延迟显示。
  - 关键词匹配与高亮，支持 long/short/ignore 标签与权重展示。
  - 与持仓、币种等页面联动，辅助快速判断。
- 登录与鉴权
  - 调用 `/api/auth/login` 完成登录，令牌保存在 `localStorage` 的 `token` 中，路由由 `PrivateRoute` 保护。

## 快速开始

前置要求：

- Node.js ≥ 18（Vite 5 要求）

安装与开发：

```bash
npm install
npm run dev
# 浏览器访问 http://localhost:5173
```

生产构建与预览：

```bash
npm run build
npm run preview
```

## 接入后端

- REST API
  - 前端统一使用 `axios` 基于 `baseURL: '/api'` 调用后端接口，开发环境通过 Vite 代理到真实后端。
  - 如需修改后端地址，请编辑 [vite.config.ts](vite.config.ts) 中的代理：

```ts
server: {
  proxy: {
    '/api': {
      target: 'http://你的后端主机:端口',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\\/api/, '/api')
    }
  }
}
```

- WebSocket
  - 新闻面板默认连接 `ws://{当前页面主机}:{端口}/ws`。
  - 典型做法：在反向代理/Nginx 中将 `/ws` 转发到后端的 WebSocket 服务；或与前端同源部署。

## 目录结构

- `src/components`：通用组件（Navbar、NewsPanel、KlineChart、OrderButtons 等）。
- `src/pages`：页面（OrdersPage、CoinPage、KeywordPage、MarketPage、ConfigPage、ScriptExecutor 等）。
- `src/services`：接口封装（`authApi`、`accountApi`、`newsApi`、`orderApi`、`scriptApi` 等），统一 `baseURL: '/api'`。
- `src/store` / `src/stores`：状态管理（Zustand）。
- `src/types`：类型定义。
- `vite.config.ts`：开发服务器与代理配置、构建优化与别名（`@` 指向 `src`）。
- `public/assets`：静态资源（已包含 `logo.png`，可放置 README 使用的截图）。

## 技术栈

- 构建与框架：Vite 5、React 18、TypeScript 5
- UI 与可视化：Ant Design 5、@ant-design/charts、lightweight-charts
- 状态与网络：Zustand、Axios

## 常用脚本

- 开发：`npm run dev`
- 构建：`npm run build`
- 本地预览生产包：`npm run preview`

## 注意事项

- 开发环境 HMR 覆盖层已关闭（`hmr.overlay = false`），便于始终展示监控界面。
- 登录接口的失败状态码 401 会触发全局未授权事件并跳转登录。
- 若新闻面板不显示数据，请确认后端 WebSocket `/ws` 路径与反代配置已生效。

## 后端说明

- 后端使用 Rust 开发，面向交易场景进行性能与稳定性优化，核心交易链路延迟可达毫秒级。
- 后端暂未开源；本仓库仅开源前端以提供实现思路与界面示例，供参考或二次开发。

## 打赏与联系

- BSC（BEP‑20）收款地址：`0x584d8f38b408473bf8f61da88298c60b9266aa83`
- 微信收款码：见下图：

![微信收款码](public/assets/wechat-pay.png)

- 联系邮箱：`dongpouu@gmail.com`

## 免责声明与风险提示

- 本项目代码与文档仅用于学习研究与技术交流，不构成任何投资建议或交易信号。
- 数字资产具有高风险，使用者应自行评估并承担全部后果。作者不对因使用本项目造成的任何损失负责。
- 本前端不存储私钥/助记词等敏感信息，请勿在浏览器或日志中暴露任何密钥、API Key 或账户信息。
- 若启用自动下单等功能，请先在模拟/小额环境充分验证后再用于实盘。
- 打赏完全自愿且不可退款；请勿向非 BSC 链地址转账，以免资产不可达。
- 使用本项目需遵守所在司法辖区的法律法规与交易所用户协议。
