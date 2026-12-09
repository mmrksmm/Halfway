// On-device language model via WebLLM (WebGPU). Runs in a web worker so the
// interface never freezes. After the first download the model is cached by the
// browser and works with no internet connection. Nothing leaves the device.

const WEBLLM_URL = 'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.87/+esm';

export const MODELS = [
  { id: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC', label: 'Light', size: 'about 0.4 GB', note: 'Recommended. First phrase in about 3 seconds on a typical laptop.' },
  { id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC', label: 'Balanced', size: 'about 1 GB', note: 'More natural phrases. Needs a dedicated graphics card.' },
  { id: 'Llama-3.2-3B-Instruct-q4f16_1-MLC', label: 'Best', size: 'about 2 GB', note: 'Most natural. Only for powerful computers.' },
];

let lib = null;
let engine = null;
let currentId = null;

export const hasWebGPU = () => typeof navigator !== 'undefined' && !!navigator.gpu;

async function webllm() {
  if (!lib) lib = await import(WEBLLM_URL);
  return lib;
}

// WebLLM's own hasModelInCache() reports false for models that are in fact
// cached, so look at its caches directly: the model's config file and weights.
export async function isCached(id) {
  try {
    if (typeof caches === 'undefined') return false;
    const has = async (name, test) => (await (await caches.open(name)).keys()).some((r) => test(r.url));
    const inConfig = await has('webllm/config', (u) => u.includes(`/${id}/`) && u.endsWith('mlc-chat-config.json'));
    const inModel = await has('webllm/model', (u) => u.includes(`/${id}/`));
    return inConfig && inModel;
  } catch {
    return false;
  }
}

export async function loadModel(id, onProgress) {
  if (engine && currentId === id) return;
  await unloadModel();
  const { CreateWebWorkerMLCEngine } = await webllm();
  const worker = new Worker(new URL('./llm-worker.js', import.meta.url), { type: 'module' });
  engine = await CreateWebWorkerMLCEngine(worker, id, {
    initProgressCallback: (p) => onProgress?.({ progress: p.progress ?? 0, text: p.text ?? '' }),
  });
  currentId = id;
}

export async function unloadModel() {
  if (!engine) return;
  try {
    await engine.unload();
  } catch {
    // ignore
  }
  engine = null;
  currentId = null;
}

export const isReady = () => !!engine;
export const loadedModel = () => currentId;

// Three short numbered lines are about 40 tokens; 90 leaves headroom (so the
// third line is not cut off mid-sentence) while
// stopping a rambling model early.
const MAX_TOKENS = 90;

// Streams the answer: onText gets the whole text so far after every token, so
// each reply can be shown the moment its line is finished.
export async function complete(messages, onText = null) {
  if (!engine) throw new Error('Model is not loaded');
  const chunks = await engine.chat.completions.create({
    messages, temperature: 0.6, top_p: 0.9, max_tokens: MAX_TOKENS, stream: true,
  });
  let text = '';
  for await (const chunk of chunks) {
    text += chunk.choices[0]?.delta?.content ?? '';
    onText?.(text);
    // Done as soon as the third line is complete.
    if (/(^|\n)\s*3[.)][^\n]+\n/.test(text)) {
      await engine.interruptGenerate();
      break;
    }
  }
  return text;
}

// A first tiny generation compiles the GPU kernels, so the person's first real
// request does not pay that one-off cost.
export async function interrupt() {
  try {
    await engine?.interruptGenerate();
  } catch {
    // nothing running
  }
}

export async function warmUp() {
  if (!engine) return;
  await engine.chat.completions.create({ messages: [{ role: 'user', content: 'Hi' }], max_tokens: 2 });
  await engine.resetChat();
}
