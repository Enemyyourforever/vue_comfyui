# 仓库文件说明

面向维护者：各文件职责一览。业务入口与数据流：`App.vue`（浏览器）↔ `backend/server.js`（BFF）↔ 本机 ComfyUI HTTP/WS。

## 根目录

| 路径 | 作用 |
|------|------|
| `package.json` | 依赖与脚本：`dev` / `build` / `start` 等 |
| `vite.config.js` | 前端构建与开发服务器；开发时将 `/api` 代理到 `PORT` 对应的后端 |
| `index.html` | Vite 入口 HTML（若存在） |
| `.env` | 本地配置与密钥（默认被 Git 忽略） |
| `.env.example` | 与 `.env` 相同的变量名与顺序，值为占位 |

`.env` 与 `.env.example` 建议保持变量集合一致；复制示例后填入真实值即可。
| `LICENSE` | MIT 许可 |
| `SECURITY.md` | 暴露面与安全注意 |
| `README.md` | 安装、运行、环境变量表 |

## 前端 `src/`

| 路径 | 作用 |
|------|------|
| `main.js` | 创建 Vue 应用并挂载 |
| `App.vue` | 全部 UI：引擎状态、模型/采样参数、LoRA、提示词、智谱翻译扩写、组装 ComfyUI workflow、生图、轮询历史结果与 **BFF 进度接口**、画廊与批量下载；样式为 scoped |

## 后端 `backend/`

| 路径 | 作用 |
|------|------|
| `server.js` | Express：静态托管 `dist`、注册 REST；转发 ComfyUI 与智谱；进程内维护 ComfyUI 子进程（Windows 便携包一键启动）；`SIGINT` 时可选结束子进程 |
| `config.js` | 从 `process.env` 读取端口、ComfyUI 地址、`client_id`、智谱 API 等默认值 |
| `lib/comfyProgressRadar.js` | 连接 ComfyUI WebSocket，解析 `progress` / 执行结束消息，供 `/api/comfy/progress` 与生成任务归零使用 |
| `lib/zhipuClient.js` | 调用智谱 `chat/completions` 单函数封装 |

## 构建产物

| 路径 | 作用 |
|------|------|
| `dist/` | `npm run build` 输出；由 `server.js` 在同端口与 `/api` 一并提供 |

## `.github/`

| 路径 | 作用 |
|------|------|
| `ISSUE_TEMPLATE/bug_report.md` | Issue 模板（可选使用） |
