<template>
  <div class="ai-console">
    <div class="header-area">
      <h2>🚀 Pro 级全栈算力中枢</h2>
      <el-button :type="isEngineRunning ? 'success' : 'danger'" size="large" icon="VideoPlay" :loading="isStartingEngine" @click="startComfyUIEngine">
        {{ isEngineRunning ? '🟢 引擎已连接' : (isStartingEngine ? '连接中...' : '🔥 连接引擎') }}
      </el-button>
    </div>

    <div class="main-workspace">
      <div class="left-panel">
        <el-card shadow="never" class="control-card">
          <el-form label-width="100px" size="default">

            <el-divider content-position="left">基础引擎参数</el-divider>
            <el-form-item label="底模 (Model)">
              <el-select v-model="config.ckpt_name" placeholder="请先连接引擎获取模型..." style="width: 100%;">
                <el-option v-for="item in options.checkpoints" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>

            <el-row :gutter="10">
              <el-col :xs="24" :sm="12">
                <el-form-item label="采样器名称">
                  <el-select v-model="config.sampler_name" style="width: 100%;">
                    <el-option v-for="item in options.samplers" :key="item" :label="item" :value="item" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="12">
                <el-form-item label="调度器">
                  <el-select v-model="config.scheduler" style="width: 100%;">
                    <el-option v-for="item in options.schedulers" :key="item" :label="item" :value="item" />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="10">
              <el-col :xs="24" :sm="12">
                <el-form-item label="宽度 (Width)">
                  <el-input-number v-model="config.width" :step="64" :min="256" :max="2048" style="width: 100%;" />
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="12">
                <el-form-item label="高度 (Height)">
                  <el-input-number v-model="config.height" :step="64" :min="256" :max="2048" style="width: 100%;" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="10">
              <el-col :xs="24" :sm="12">
                <el-form-item label="步数 (Steps)">
                  <el-input-number v-model="config.steps" :min="1" :max="100" style="width: 100%;" />
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="12">
                <el-form-item label="CFG">
                  <el-input-number v-model="config.cfg" :step="0.5" :min="1" :max="20" style="width: 100%;" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="10">
              <el-col :xs="24" :sm="12">
                <el-form-item label="降噪强度">
                  <el-input-number v-model="config.denoise" :step="0.05" :min="0" :max="1" style="width: 100%;" />
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="12">
                <el-form-item label="生成批次">
                  <el-input-number v-model="config.batch_size" :min="1" :max="8" style="width: 100%;" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="10">
              <el-col :xs="24" :sm="14">
                <el-form-item label="随机种子">
                  <el-input v-model.number="config.seed">
                    <template #append>
                      <el-button @click="config.seed = Math.floor(Math.random() * 1e9)">🎲</el-button>
                    </template>
                  </el-input>
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="10">
                <el-form-item label="生成后控制" label-width="85px">
                  <el-select v-model="config.seedControl" style="width: 100%;">
                    <el-option label="fixed" value="fixed" />
                    <el-option label="increment" value="increment" />
                    <el-option label="decrement" value="decrement" />
                    <el-option label="randomize" value="randomize" />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>

            <el-divider content-position="left">微调模型 (LoRA) <el-button type="primary" link size="small" @click="addLora">+ 添加</el-button></el-divider>

            <div v-for="(lora, index) in config.loras" :key="index" class="lora-item">
              <el-row :gutter="5" align="middle">
                <el-col :xs="13" :sm="13">
                  <el-select v-model="lora.name" placeholder="选择 LoRA" style="width: 100%;" size="small" clearable>
                    <el-option v-for="item in options.loras" :key="item" :label="item" :value="item" />
                  </el-select>
                </el-col>
                <el-col :xs="8" :sm="8">
                  <el-input-number v-model="lora.weight" :step="0.1" :min="-2" :max="2" size="small" style="width: 100%;" />
                </el-col>
                <el-col :xs="3" :sm="3" style="text-align: right;">
                  <el-button type="danger" link icon="Close" title="删除" @click="removeLora(index)"></el-button>
                </el-col>
              </el-row>
            </div>

            <el-divider content-position="left">咒语控制台中枢</el-divider>

            <div class="prompt-container">
              <span class="prompt-label">正向提示</span>
              <div class="prompt-wrapper">
                <el-input v-model="config.positivePrompt" type="textarea" :rows="4" resize="none" />
                <div class="inner-actions">
                  <el-button link size="small" @click="resetPrompt('positive')">默认</el-button>
                  <el-button link type="danger" size="small" @click="clearPrompt('positive')">清空</el-button>
                  <el-button type="primary" size="small" plain :loading="isLoadingAI.posTrans" @click="toggleTranslate('positive')">
                    {{ translateState.positive.isTranslated ? '📄 原文' : '🌐 翻译' }}
                  </el-button>
                  <el-button type="success" size="small" plain :loading="isLoadingAI.posExp" @click="handleExpand('positive')">✨ 扩写</el-button>
                </div>
              </div>
            </div>

            <div class="prompt-container">
              <span class="prompt-label">反向提示</span>
              <div class="prompt-wrapper">
                <el-input v-model="config.negativePrompt" type="textarea" :rows="3" resize="none" />
                <div class="inner-actions">
                  <el-button link size="small" @click="resetPrompt('negative')">默认</el-button>
                  <el-button link type="danger" size="small" @click="clearPrompt('negative')">清空</el-button>
                  <el-button type="primary" size="small" plain :loading="isLoadingAI.negTrans" @click="toggleTranslate('negative')">
                    {{ translateState.negative.isTranslated ? '📄 原文' : '🌐 翻译' }}
                  </el-button>
                  <el-button type="success" size="small" plain :loading="isLoadingAI.negExp" @click="handleExpand('negative')">✨ 扩写</el-button>
                </div>
              </div>
            </div>

            <div class="action-footer">
              <el-button type="info" size="large" plain class="reset-btn" @click="resetAllSettings" title="还原所有配置">重置</el-button>
              <el-button type="primary" size="large" :loading="isGenerating" @click="generateImage" class="gen-btn">
                {{ isGenerating ? `显卡咆哮中... (${renderProgress}%)` : '🔮 召唤神图' }}
              </el-button>
            </div>

          </el-form>
        </el-card>
      </div>

      <div class="right-panel">

        <div class="gallery-header" v-if="generatedImages.length > 0">
          <div class="selection-controls">
            <el-checkbox
                :model-value="isAllSelected"
                :indeterminate="isIndeterminate"
                @change="handleSelectAll">
              全选
            </el-checkbox>
            <span class="selection-count">已选 {{ selectedImages.length }} / {{ generatedImages.length }} 张</span>
          </div>
          <div class="batch-actions">
            <el-button
                type="primary"
                icon="Download"
                :disabled="selectedImages.length === 0"
                @click="batchDownload">
              批量下载 ({{ selectedImages.length }})
            </el-button>
          </div>
        </div>

        <div class="gallery">
          <template v-if="isGenerating">
            <div class="image-box transparent-box generating-panel">
              <el-progress type="dashboard" :percentage="renderProgress" :stroke-width="6" color="#409eff" />
              <span class="status-text">{{ generatingHint }}</span>
            </div>
          </template>

          <template v-else-if="generatedImages.length > 0">
            <div class="image-box transparent-box"
                 v-for="(img, idx) in generatedImages"
                 :key="idx"
                 :class="{ 'is-selected': selectedImages.includes(img) }">

              <div class="checkbox-overlay" @click.stop>
                <el-checkbox
                    :model-value="selectedImages.includes(img)"
                    @change="toggleSelect(img)"
                    size="large" />
              </div>

              <el-image :src="img" :preview-src-list="generatedImages" fit="contain" class="final-image" title="点击放大预览" />

              <div class="image-tools">
                <el-button type="success" round icon="Download" @click.stop="downloadImage(img)">保存本地</el-button>
              </div>
            </div>
          </template>

          <template v-else>
            <div class="empty-state">
              <h2>画面即将在此呈现</h2>
              <p>请在左侧调整参数后，点击召唤神图</p>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'

/** 接口基址：未配置时为空，请求走当前站点同源（或由 Vite 将 /api 代理到后端） */
const BFF_URL = String(import.meta.env.VITE_BFF_URL ?? '')
  .trim()
  .replace(/\/+$/, '')

const isStartingEngine = ref(false)
const isEngineRunning = ref(false)
const isGenerating = ref(false)

const isLoadingAI = reactive({ posTrans: false, posExp: false, negTrans: false, negExp: false })
/** 生图时 0–100，轮询 BFF /api/comfy/progress（与 ComfyUI WS 同步） */
const renderProgress = ref(0)
let progressPollTimer = null

const generatedImages = ref([])
const selectedImages = ref([])

const DEFAULT_POS_PROMPT = "1girl"
const DEFAULT_NEG_PROMPT = "(worst quality, low quality:1.4), (normal quality:1.4), lowres, bad anatomy, bad hands, missing fingers, extra digit, blurry, watermark, text, ugly, deformed"

const options = reactive({
  checkpoints: [], loras: [], samplers: [],
  schedulers: ['karras', 'normal', 'exponential', 'sgm_uniform', 'simple', 'ddim_uniform']
})

const config = reactive({
  ckpt_name: '', sampler_name: 'dpmpp_2m', scheduler: 'karras',
  width: 512, height: 768, batch_size: 2,
  steps: 20, cfg: 8, denoise: 1.0,
  seed: Math.floor(Math.random() * 1e9),
  seedControl: 'randomize',
  loras: [],
  positivePrompt: DEFAULT_POS_PROMPT,
  negativePrompt: DEFAULT_NEG_PROMPT
})

const translateState = reactive({
  positive: { isTranslated: false, original: '' },
  negative: { isTranslated: false, original: '' }
})

/** 画廊是否全选 */
const isAllSelected = computed(() => {
  return generatedImages.value.length > 0 && selectedImages.value.length === generatedImages.value.length
})

/** 画廊部分选中 */
const isIndeterminate = computed(() => {
  return selectedImages.value.length > 0 && selectedImages.value.length < generatedImages.value.length
})

/** 生图占位区文案：100% 后历史接口可能尚未返回，单独说明避免误解为「卡了多次」 */
const generatingHint = computed(() => {
  const n = config.batch_size
  if (renderProgress.value >= 100) {
    return `GPU 已完成，正在取回 ${n} 张预览…`
  }
  return `采样中（本批 ${n} 张）`
})

/** 切换单张缩略图的选中 */
const toggleSelect = (imgUrl) => {
  const index = selectedImages.value.indexOf(imgUrl)
  if (index === -1) {
    selectedImages.value.push(imgUrl)
  } else {
    selectedImages.value.splice(index, 1)
  }
}

/** 全选或清空选中 */
const handleSelectAll = (val) => {
  selectedImages.value = val ? [...generatedImages.value] : []
}

/** 依次触发下载，短间隔避免浏览器拦截多文件 */
const batchDownload = async () => {
  if (selectedImages.value.length === 0) return
  ElMessage.info(`开始打包下载 ${selectedImages.value.length} 张图片...`)

  for (let i = 0; i < selectedImages.value.length; i++) {
    await downloadImage(selectedImages.value[i])
    await new Promise(resolve => setTimeout(resolve, 300))
  }
  ElMessage.success('批量下载指令已全部发送！')
}

/** 在左侧追加一行 LoRA */
const addLora = () => config.loras.push({ name: '', weight: 0.8 })

/** 删除指定下标的 LoRA 行 */
const removeLora = (index) => config.loras.splice(index, 1)

/** 正向/反向提示词恢复内置默认并退出「已翻译」态 */
const resetPrompt = (type) => {
  if (type === 'positive') config.positivePrompt = DEFAULT_POS_PROMPT;
  else config.negativePrompt = DEFAULT_NEG_PROMPT;
  translateState[type].isTranslated = false;
}

/** 清空正向或反向提示词 */
const clearPrompt = (type) => {
  if (type === 'positive') config.positivePrompt = '';
  else config.negativePrompt = '';
  translateState[type].isTranslated = false;
}

/** 停止轮询 BFF 进度 */
function stopProgressPolling() {
  if (progressPollTimer != null) {
    clearInterval(progressPollTimer)
    progressPollTimer = null
  }
}

/** 生图过程中定时拉取 /api/comfy/progress，单调更新 renderProgress */
function startProgressPolling() {
  stopProgressPolling()
  progressPollTimer = setInterval(async () => {
    try {
      const r = await fetch(`${BFF_URL}/api/comfy/progress`)
      const j = await r.json()
      const p = Number(j.progress)
      if (!Number.isFinite(p)) return
      const next = Math.min(100, Math.max(renderProgress.value, p))
      if (next !== renderProgress.value) renderProgress.value = next
    } catch (_) {}
  }, 300)
}

/** 表单、画廊与进度恢复初始态 */
const resetAllSettings = () => {
  config.ckpt_name = options.checkpoints.length ? options.checkpoints[0] : '';
  config.sampler_name = 'dpmpp_2m'; config.scheduler = 'karras';
  config.width = 512; config.height = 768; config.batch_size = 2;
  config.steps = 20; config.cfg = 8; config.denoise = 1.0;
  config.seed = Math.floor(Math.random() * 1e9); config.seedControl = 'randomize';
  config.loras = [];
  config.positivePrompt = DEFAULT_POS_PROMPT; config.negativePrompt = DEFAULT_NEG_PROMPT;

  translateState.positive = { isTranslated: false, original: '' };
  translateState.negative = { isTranslated: false, original: '' };

  generatedImages.value = [];
  selectedImages.value = [];
  isGenerating.value = false;
  stopProgressPolling()
  renderProgress.value = 0;

  ElMessage.success('🚀 所有参数已重置！');
}

/** 按 URL 拉取图片 blob 并触发浏览器下载 */
const downloadImage = async (urlStr) => {
  try {
    const response = await fetch(urlStr)
    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `ComfyUI_${config.seed}_${new Date().getTime()}.png`
    document.body.appendChild(a); a.click(); document.body.removeChild(a); window.URL.revokeObjectURL(url)
  } catch (error) { ElMessage.error('图片下载失败！') }
}

/** 请求 BFF 探测 ComfyUI；成功则拉模型列表 */
const checkEngineStatus = async () => {
  try {
    const res = await fetch(`${BFF_URL}/api/comfy/status`)
    const { isRunning } = await res.json()
    if (isRunning) { isEngineRunning.value = true; fetchModelData(); return true }
  } catch (e) { return false }
  return false
}

onMounted(() => checkEngineStatus())
onUnmounted(() => stopProgressPolling())

/** 若未运行则 POST 启动，并轮询直到 status 成功 */
const startComfyUIEngine = async () => {
  if (isEngineRunning.value) return ElMessage.success('引擎已经在运行中，直接画吧！')
  isStartingEngine.value = true
  try {
    const res = await fetch(`${BFF_URL}/api/comfy/start`, { method: 'POST' })
    if (res.ok) {
      const timer = setInterval(async () => {
        if (await checkEngineStatus()) {
          clearInterval(timer); isStartingEngine.value = false; ElMessage.success('🎉 引擎连接成功！')
        }
      }, 2000)
    }
  } catch (e) { ElMessage.error('无法连接 Node 后端！'); isStartingEngine.value = false }
}

/** 从 ComfyUI object_info 填充模型与采样器下拉 */
const fetchModelData = async () => {
  try {
    const res = await fetch(`${BFF_URL}/api/comfy/info`)
    const { success, data } = await res.json()
    if (success) {
      options.checkpoints = data.checkpoints; options.loras = data.loras; options.samplers = data.samplers
      if (options.checkpoints.length && !config.ckpt_name) config.ckpt_name = options.checkpoints[0]
    }
  } catch (error) { }
}

/** 智谱互译：在原文与译文之间切换；首次调用走 /api/zhipu/translate */
const toggleTranslate = async (boxType) => {
  const text = boxType === 'positive' ? config.positivePrompt : config.negativePrompt;
  const state = translateState[boxType];

  if (!text) return ElMessage.warning('请先输入需要翻译的内容！');

  if (state.isTranslated) {
    if (boxType === 'positive') config.positivePrompt = state.original;
    else config.negativePrompt = state.original;
    state.isTranslated = false;
    return;
  }

  const loadKey = boxType === 'positive' ? 'posTrans' : 'negTrans';
  isLoadingAI[loadKey] = true;

  try {
    const res = await fetch(`${BFF_URL}/api/zhipu/translate`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text })
    });
    const { success, data, message } = await res.json();
    if (success) {
      state.original = text;
      if (boxType === 'positive') config.positivePrompt = data;
      else config.negativePrompt = data;
      state.isTranslated = true;
    } else { ElMessage.error(`API 报错: ${message}`); }
  } catch (e) { ElMessage.error('调用后端失败'); }
  finally { isLoadingAI[loadKey] = false; }
}

/** 智谱扩写英文提示词，走 /api/zhipu/expand */
const handleExpand = async (boxType) => {
  const text = boxType === 'positive' ? config.positivePrompt : config.negativePrompt;
  if (!text) return ElMessage.warning('请先输入需要处理的提示词！');

  const loadKey = boxType === 'positive' ? 'posExp' : 'negExp';
  isLoadingAI[loadKey] = true;

  try {
    const res = await fetch(`${BFF_URL}/api/zhipu/expand`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text })
    });
    const { success, data, message } = await res.json();
    if (success) {
      if (boxType === 'positive') config.positivePrompt = data;
      else config.negativePrompt = data;
      translateState[boxType].isTranslated = false;
      ElMessage.success('扩写成功！');
    } else { ElMessage.error(`API 报错: ${message}`); }
  } catch (e) { ElMessage.error('调用后端失败'); }
  finally { isLoadingAI[loadKey] = false; }
}

/** 按「生成后控制」在单次成功出图后更新 seed */
const applySeedControl = () => {
  if (config.seedControl === 'increment') config.seed += 1
  else if (config.seedControl === 'decrement') config.seed -= 1
  else if (config.seedControl === 'randomize') config.seed = Math.floor(Math.random() * 1e9)
}

/**
 * 组装 SD 默认 workflow（含可选 LoRA 链），提交 /api/generate，
 * 轮询 /api/comfy/progress 与 /api/comfy/history 直至出图
 */
const generateImage = async () => {
  if (!config.ckpt_name) return ElMessage.error('缺少底层大模型！')
  isGenerating.value = true;
  generatedImages.value = [];
  selectedImages.value = [];

  renderProgress.value = 0;
  startProgressPolling()

  const workflow = {
    "3": { class_type: "KSampler", inputs: { seed: config.seed, steps: config.steps, cfg: config.cfg, sampler_name: config.sampler_name, scheduler: config.scheduler, denoise: config.denoise, model: ["4", 0], positive: ["6", 0], negative: ["7", 0], latent_image: ["5", 0] } },
    "4": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: config.ckpt_name } },
    "5": { class_type: "EmptyLatentImage", inputs: { width: config.width, height: config.height, batch_size: config.batch_size } },
    "6": { class_type: "CLIPTextEncode", inputs: { text: config.positivePrompt, clip: ["4", 1] } },
    "7": { class_type: "CLIPTextEncode", inputs: { text: config.negativePrompt, clip: ["4", 1] } },
    "8": { class_type: "VAEDecode", inputs: { samples: ["3", 0], vae: ["4", 2] } },
    "9": { class_type: "PreviewImage", inputs: { images: ["8", 0] } }
  }

  let lastModelNode = "4", lastModelOut = 0; let lastClipNode = "4", lastClipOut = 1; let loraNodeIdStart = 10;
  const activeLoras = config.loras.filter(l => l.name);

  activeLoras.forEach((lora) => {
    const currentId = loraNodeIdStart.toString();
    workflow[currentId] = {
      class_type: "LoraLoader", inputs: { lora_name: lora.name, strength_model: lora.weight, strength_clip: lora.weight, model: [lastModelNode, lastModelOut], clip: [lastClipNode, lastClipOut] }
    };
    lastModelNode = currentId; lastModelOut = 0; lastClipNode = currentId; lastClipOut = 1; loraNodeIdStart++;
  });

  workflow["3"].inputs.model = [lastModelNode, lastModelOut];
  workflow["6"].inputs.clip = [lastClipNode, lastClipOut];
  workflow["7"].inputs.clip = [lastClipNode, lastClipOut];

  try {
    const res = await fetch(`${BFF_URL}/api/generate`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: workflow })
    });
    const { success, data } = await res.json();

    if (success && data.prompt_id) {
      const promptId = data.prompt_id;
      const resultTimer = setInterval(async () => {
        const histRes = await fetch(`${BFF_URL}/api/comfy/history/${promptId}`);
        const histData = await histRes.json();

        if (histData.success && histData.data[promptId]) {
          clearInterval(resultTimer);
          stopProgressPolling()
          renderProgress.value = 100;

          const outputs = histData.data[promptId].outputs;
          const imageNode = outputs["9"] || Object.values(outputs)[0];

          if (imageNode && imageNode.images && imageNode.images.length > 0) {
            generatedImages.value = imageNode.images.map(img =>
                `${BFF_URL}/api/comfy/view?filename=${img.filename}&subfolder=${img.subfolder}&type=${img.type}`
            );
            applySeedControl();
          }
          isGenerating.value = false;
        }
      }, 1500);
    } else { stopProgressPolling(); ElMessage.error('生图被驳回，请检查后端报错'); isGenerating.value = false; }
  } catch (error) { stopProgressPolling(); ElMessage.error('网络中断'); isGenerating.value = false; }
}
</script>

<style scoped>
.ai-console {
  max-width: 1700px;
  margin: 15px auto;
  font-family: 'Helvetica Neue', Helvetica, 'Microsoft YaHei', sans-serif;
  height: 95vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.header-area {
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 15px; flex-shrink: 0; padding: 0 10px;
}

.main-workspace {
  display: flex; gap: 25px; flex: 1;
  min-height: 0;
  overflow: hidden;
}

.left-panel {
  flex: 0 0 580px;
  height: 100%;
  overflow-y: auto;
  padding-right: 15px;
}

.left-panel::-webkit-scrollbar { width: 6px; }
.left-panel::-webkit-scrollbar-track { background: transparent; }
.left-panel::-webkit-scrollbar-thumb { background: #dcdfe6; border-radius: 4px; }
.left-panel::-webkit-scrollbar-thumb:hover { background: #a8abb2; }

.control-card {
  border-radius: 12px; border: none; background: #fff;
  padding-bottom: 20px;
}
:deep(.el-form-item) { margin-bottom: 22px; }
:deep(.el-divider--horizontal) { margin: 30px 0 20px 0; }

.lora-item {
  background: #f8f9fa; padding: 8px 12px; border-radius: 8px;
  margin-bottom: 12px; border: 1px solid #ebeef5;
}

.prompt-container { margin-bottom: 25px; }
.prompt-label { display: block; font-size: 14px; color: #606266; margin-bottom: 10px; font-weight: 500;}
.prompt-wrapper { position: relative; width: 100%; }
.prompt-wrapper :deep(.el-textarea__inner) {
  padding-bottom: 42px !important; border-radius: 8px; box-shadow: 0 2px 6px rgba(0,0,0,0.02);
}
.inner-actions {
  position: absolute; bottom: 6px; right: 8px; display: flex; gap: 4px;
  background: rgba(255, 255, 255, 0.95); border-radius: 6px; padding: 2px 6px;
}

.action-footer { display: flex; gap: 15px; margin-top: 25px; }
.reset-btn { width: 110px; font-weight: bold; border-radius: 8px; }
.gen-btn { flex: 1; font-weight: bold; font-size: 16px; border-radius: 8px; letter-spacing: 2px; }

.right-panel {
  flex: 1;
  height: 100%;
  overflow-y: auto;
  background-color: #f0f2f5; border-radius: 12px; padding: 20px;
  display: flex; flex-direction: column;
}

.right-panel::-webkit-scrollbar { width: 8px; }
.right-panel::-webkit-scrollbar-track { background: transparent; }
.right-panel::-webkit-scrollbar-thumb { background: #c0c4cc; border-radius: 4px; }

.gallery-header {
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 20px; padding: 12px 20px; background: white;
  border-radius: 10px; box-shadow: 0 4px 12px rgba(0,0,0,0.04);
  flex-shrink: 0;
}
.selection-controls { display: flex; align-items: center; gap: 15px; }
.selection-count { color: #606266; font-size: 14px; font-weight: 500; }

.gallery {
  display: flex; flex-wrap: wrap; gap: 20px; width: 100%;
  justify-content: center; align-items: flex-start; align-content: flex-start;
}

.transparent-box { background: transparent !important; box-shadow: none !important; }

.generating-panel {
  flex: 1 1 100%;
  max-width: 100%;
}

.image-box {
  flex: 1 1 320px; max-width: 500px; height: 500px;
  display: flex; flex-direction: column; justify-content: center; align-items: center;
  position: relative; overflow: hidden; border-radius: 12px;
  transition: all 0.2s; border: 2px solid transparent;
}
.image-box.is-selected {
  border-color: #409eff; background: rgba(64, 158, 255, 0.05) !important;
}

.checkbox-overlay {
  position: absolute; top: 12px; left: 12px; z-index: 10;
  background: rgba(255, 255, 255, 0.9); border-radius: 6px; padding: 2px 8px;
  box-shadow: 0 4px 10px rgba(0,0,0,0.1); transition: all 0.2s;
}

.final-image { width: 100%; height: 100%; object-fit: contain; cursor: zoom-in; }
.status-text { margin-top: 15px; color: #409eff; font-size: 14px; font-weight: bold; }

.image-tools {
  position: absolute; bottom: -60px; transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1); opacity: 0;
}
.image-box:hover .image-tools { bottom: 25px; opacity: 1; }
.empty-state { width: 100%; text-align: center; color: #a8abb2; margin-top: 25vh; }

@media screen and (max-width: 850px) {
  .ai-console {
    height: auto; min-height: 100vh; overflow: visible; padding: 10px;
  }
  .header-area { flex-direction: column; gap: 10px; align-items: stretch; text-align: center; margin-bottom: 20px; }
  .header-area h2 { font-size: 1.3rem; margin: 0; }

  .main-workspace { flex-direction: column; overflow: visible; gap: 15px; }

  .left-panel { flex: none; width: 100%; height: auto; overflow: visible; padding-right: 0; }
  .right-panel { flex: none; width: 100%; height: auto; overflow: visible; min-height: 500px; padding: 15px 10px; }

  .gallery-header { flex-direction: column; align-items: stretch; gap: 15px; text-align: center; }
  .batch-actions .el-button { width: 100%; }

  .image-box { max-width: 100%; height: auto; min-height: 350px; }

  .image-tools { bottom: 20px; opacity: 1; }
}
</style>
