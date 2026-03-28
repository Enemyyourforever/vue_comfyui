import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { spawn } from 'child_process';
import path from 'path';
import { serverConfig as cfg } from './config.js';
import { createComfyProgressRadar } from './lib/comfyProgressRadar.js';
import { callZhipu } from './lib/zhipuClient.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(cfg.distPath));

const COMFYUI_URL = cfg.comfyUiBaseUrl;
const CLIENT_ID = cfg.comfyUiClientId;

let comfyProcess = null;

const progressRadar = createComfyProgressRadar({
  baseHttpUrl: COMFYUI_URL,
  clientId: CLIENT_ID,
});
progressRadar.start();

const zhipuCfg = {
  apiKey: cfg.zhipuApiKey,
  chatUrl: cfg.zhipuChatUrl,
  model: cfg.zhipuModel,
};

/** GET：探测 ComfyUI /system_stats 是否可用 */
app.get('/api/comfy/status', async (req, res) => {
  try {
    const response = await fetch(`${COMFYUI_URL}/system_stats`);
    if (response.ok) return res.json({ isRunning: true });
    throw new Error('Dead');
  } catch (error) {
    res.json({ isRunning: false });
  }
});

/** GET：返回当前 WS 汇总的采样进度 0–100（与下方 generate 的 client_id 一致才有值） */
app.get('/api/comfy/progress', (req, res) => {
  res.json({ progress: progressRadar.getProgress() });
});

/** POST：Windows 便携包路径下 spawn Python 启动 ComfyUI；已运行则直接成功 */
app.post('/api/comfy/start', async (req, res) => {
  try {
    const check = await fetch(`${COMFYUI_URL}/system_stats`);
    if (check.ok) return res.json({ success: true, message: '引擎已在运行！' });
  } catch (e) {}

  try {
    console.log(`\n🚀 启动底层引擎: ${cfg.comfyUiRootPath}`);
    const pythonExe = path.join(cfg.comfyUiRootPath, 'python', 'python.exe');
    const mainPy = path.join(cfg.comfyUiRootPath, 'ComfyUI', 'main.py');

    comfyProcess = spawn(pythonExe, [mainPy, '--windows-standalone-build', '--enable-cors-header', '*'], {
      cwd: cfg.comfyUiRootPath,
      detached: false,
    });

    comfyProcess.stdout.on('data', (data) => console.log(`[引擎] ${data.toString().trim()}`));
    comfyProcess.on('close', (code) => {
      comfyProcess = null;
    });

    res.json({ success: true, message: '点火指令发送成功！' });
  } catch (error) {
    res.status(500).json({ success: false, message: `启动失败: ${error.message}` });
  }
});

/** GET：拉取 object_info 并裁剪为 checkpoint / lora / sampler 列表 */
app.get('/api/comfy/info', async (req, res) => {
  try {
    const response = await fetch(`${COMFYUI_URL}/object_info`);
    const rawData = await response.json();
    const cleanData = {
      checkpoints: rawData.CheckpointLoaderSimple?.input?.required?.ckpt_name[0] || [],
      loras: rawData.LoraLoader?.input?.required?.lora_name[0] || [],
      samplers: rawData.KSampler?.input?.required?.sampler_name[0] || [],
    };
    res.json({ success: true, data: cleanData });
  } catch (error) {
    res.status(500).json({ success: false });
  }
});

/** POST：向 ComfyUI /prompt 提交 workflow；进度先归零，client_id 与 WS 一致 */
app.post('/api/generate', async (req, res) => {
  progressRadar.setProgress(0);
  try {
    const payload = {
      prompt: req.body.prompt,
      client_id: CLIENT_ID,
    };
    const response = await fetch(`${COMFYUI_URL}/prompt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    res.json({ success: true, data: await response.json() });
  } catch (error) {
    res.status(502).json({ success: false, message: 'ComfyUI 尚未启动' });
  }
});

/** GET：按 prompt_id 取历史输出（含图片节点信息） */
app.get('/api/comfy/history/:prompt_id', async (req, res) => {
  try {
    const response = await fetch(`${COMFYUI_URL}/history/${req.params.prompt_id}`);
    res.json({ success: true, data: await response.json() });
  } catch (error) {
    res.status(500).json({ success: false });
  }
});

/** GET：代理 ComfyUI /view 出图二进制为 PNG */
app.get('/api/comfy/view', async (req, res) => {
  try {
    const { filename, subfolder, type } = req.query;
    const response = await fetch(`${COMFYUI_URL}/view?filename=${filename}&subfolder=${subfolder}&type=${type}`);
    const buffer = await response.arrayBuffer();
    res.set('Content-Type', 'image/png');
    res.send(Buffer.from(buffer));
  } catch (error) {
    res.status(500).send('Error');
  }
});

/** POST：智谱 — 提示词中英互译 */
app.post('/api/zhipu/translate', async (req, res) => {
  try {
    const sysPrompt =
      '你是一个Stable Diffusion提示词翻译专家。请智能识别用户的输入：如果用户输入的是【英文】，请将其流畅地翻译成【中文】；如果用户输入的是【中文】，请将其精准翻译成【英文】（英文单词间用逗号分隔）。只返回翻译后的纯文本结果，绝对不要包含任何解释、注音或多余标点。';
    const result = await callZhipu(zhipuCfg, sysPrompt, req.body.text);
    res.json({ success: true, data: result });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

/** POST：智谱 — 扩写英文细节提示词 */
app.post('/api/zhipu/expand', async (req, res) => {
  try {
    res.json({
      success: true,
      data: await callZhipu(
        zhipuCfg,
        '扩写为细节丰富、包含光影画质词汇的纯英文提示词，只返回英文，用逗号分隔。',
        req.body.text
      ),
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

process.on('SIGINT', () => {
  if (comfyProcess && cfg.autoKillComfyui) spawn('taskkill', ['/pid', comfyProcess.pid, '/f', '/t']);
  process.exit();
});

app.listen(cfg.port, () => {
  console.log(`\n🔥 BFF 代理点火完毕: http://localhost:${cfg.port}\n`);
});
