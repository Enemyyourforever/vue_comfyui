# vue_comfyui

基于 **Vue 3 + Vite + Element Plus** 的控制台，配合 **Express BFF** 连接本机 **ComfyUI**；可选 **智谱 GLM** 做提示词翻译与扩写。

各目录与文件职责见 **[docs/FILES.md](./docs/FILES.md)**。

## 环境要求

- **Node.js**：`^20.19.0` 或 `>=22.12.0`
- **ComfyUI**：默认 `http://127.0.0.1:8188`，可通过 `COMFYUI_BASE_URL` 修改
- **一键启动**：当前针对 Windows 便携包目录（`python/python.exe`、`ComfyUI/main.py`）；其他系统请先自行启动 ComfyUI

## 快速开始

```sh
npm install
cp .env.example .env
```

编辑根目录 `.env`（键名与 `.env.example` 一致），然后：

```sh
npm run build
npm start
```

开发（前端 HMR + `/api` 代理到 `PORT`）：

```sh
npm run dev
```

## 环境变量

| 变量 | 默认 | 说明 |
|------|------|------|
| `PORT` | `3000` | BFF 端口；与 Vite 开发代理一致 |
| `COMFYUI_BASE_URL` | `http://127.0.0.1:8188` | ComfyUI HTTP 根地址 |
| `COMFYUI_CLIENT_ID` | `vue-bff-radar` | 与 WS、`/prompt` 的 client_id 一致 |
| `COMFYUI_ROOT_PATH` | — | Windows 一键启动时便携包根目录 |
| `AUTO_KILL_COMFYUI` | `false` | `true` 时退出 BFF 可 `taskkill` 子进程（Windows） |
| `ZHIPU_API_KEY` | — | 智谱 Key（推荐） |
| `VITE_ZHIPU_API_KEY` | — | 与上一项二选一，兼容旧 `.env` |
| `ZHIPU_API_BASE` | 智谱 v4 前缀 | 自定义网关时可改 |
| `ZHIPU_MODEL` | `glm-4` | 对话模型名 |
| `VITE_BFF_URL` | 空 | 非同源部署时填 BFF 根 URL；穿透同端口一般留空 |

## 安全

见 [SECURITY.md](./SECURITY.md)。

## 许可

MIT，见 [LICENSE](./LICENSE)。
