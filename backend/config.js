import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** 规范化 HTTP(S) 根地址，去掉末尾 `/`，便于拼接路径 */
function stripTrailingSlash(url) {
  return String(url).replace(/\/+$/, '');
}

const COMFYUI_BASE_URL = stripTrailingSlash(
  process.env.COMFYUI_BASE_URL || 'http://127.0.0.1:8188'
);

const ZHIPU_API_BASE = stripTrailingSlash(
  process.env.ZHIPU_API_BASE || 'https://open.bigmodel.cn/api/paas/v4'
);

const zhipuApiKey =
  process.env.ZHIPU_API_KEY || process.env.VITE_ZHIPU_API_KEY || '';

export const serverConfig = {
  port: Number(process.env.PORT || '3000') || 3000,
  comfyUiBaseUrl: COMFYUI_BASE_URL,
  comfyUiClientId: process.env.COMFYUI_CLIENT_ID || 'vue-bff-radar',
  comfyUiRootPath: process.env.COMFYUI_ROOT_PATH,
  autoKillComfyui: process.env.AUTO_KILL_COMFYUI === 'true',
  zhipuApiKey: zhipuApiKey,
  zhipuChatUrl: `${ZHIPU_API_BASE}/chat/completions`,
  zhipuModel: process.env.ZHIPU_MODEL || 'glm-4',
  distPath: path.join(__dirname, '..', 'dist'),
};
