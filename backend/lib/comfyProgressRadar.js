import { WebSocket } from 'ws';

/**
 * 由 ComfyUI HTTP 根地址推导 WebSocket URL（含与 /prompt 一致的 clientId）
 */
function comfyWsUrl(baseHttpUrl, clientId) {
  const u = new URL(baseHttpUrl);
  const wsProto = u.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${wsProto}//${u.host}/ws?clientId=${encodeURIComponent(clientId)}`;
}

/** Node 的 ws 常把文本帧当成 Buffer；必须转成字符串再 JSON.parse */
function wsMessageToString(data) {
  if (typeof data === 'string') return data;
  if (Buffer.isBuffer(data)) return data.toString('utf8');
  if (data instanceof ArrayBuffer) return new TextDecoder('utf8').decode(data);
  if (ArrayBuffer.isView(data)) return new TextDecoder('utf8').decode(data);
  return null;
}

/**
 * 维持一条到 ComfyUI 的长连，解析采样进度；断线约 3s 后重连。
 * @returns 读/写 0–100 进度、手动归零、启动连接
 */
export function createComfyProgressRadar({ baseHttpUrl, clientId }) {
  let progress = 0;

  function connect() {
    const ws = new WebSocket(comfyWsUrl(baseHttpUrl, clientId));
    ws.on('open', () => console.log('🟢 进度雷达已连接 ComfyUI'));
    ws.on('message', (data) => {
      try {
        const raw = wsMessageToString(data);
        if (raw == null) return;
        const msg = JSON.parse(raw);
        if (msg.type === 'progress' && msg.data?.max > 0) {
          progress = Math.round((msg.data.value / msg.data.max) * 100);
        } else if (msg.type === 'execution_success' || msg.type === 'execution_interrupted') {
          progress = 100;
        }
      } catch (e) {}
    });
    ws.on('error', () => {});
    ws.on('close', () => setTimeout(connect, 3000));
  }

  return {
    getProgress: () => progress,
    setProgress: (n) => {
      progress = n;
    },
    start: () => connect(),
  };
}
