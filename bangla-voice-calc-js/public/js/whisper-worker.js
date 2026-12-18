const TRANSFORMERS_URL = [
  'https://',
  'cdn.jsdelivr.net',
  '/npm/@huggingface/transformers@3/dist/transformers.min.js'
].join('');

const MODEL_ID = 'shamim1122/whisper-small-bangla-onnx';
let transcriber = null;
let activeDevice = 'wasm';
let transformersModule = null;

async function getTransformers() {
  if (!transformersModule) {
    transformersModule = await import(TRANSFORMERS_URL);
    transformersModule.env.allowLocalModels = false;
    transformersModule.env.useBrowserCache = true;
  }
  return transformersModule;
}

async function detectDevice() {
  if (typeof navigator !== 'undefined' && 'gpu' in navigator) {
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (adapter) return 'webgpu';
    } catch {
      // fall back to wasm
    }
  }
  return 'wasm';
}

async function ensureModelLoaded() {
  if (transcriber) return { transcriber, device: activeDevice };

  const { pipeline } = await getTransformers();
  activeDevice = await detectDevice();
  self.postMessage({ type: 'status', message: `লোড হচ্ছে (${activeDevice.toUpperCase()})...` });

  transcriber = await pipeline('automatic-speech-recognition', MODEL_ID, {
    device: activeDevice,
    dtype: activeDevice === 'webgpu' ? 'fp32' : 'q8',
    progress_callback: (progress) => {
      self.postMessage({ type: 'progress', progress });
    }
  });

  self.postMessage({ type: 'ready', device: activeDevice });
  return { transcriber, device: activeDevice };
}

self.addEventListener('message', async (event) => {
  const { type, audio, requestId } = event.data || {};

  if (type === 'load') {
    try {
      await ensureModelLoaded();
    } catch (err) {
      self.postMessage({ type: 'error', requestId, error: err?.message || String(err) });
    }
    return;
  }

  if (type === 'transcribe') {
    try {
      const { transcriber: model } = await ensureModelLoaded();
      const start = performance.now();
      const output = await model(audio, {
        language: 'bn',
        task: 'transcribe',
        chunk_length_s: 30,
        stride_length_s: 5,
        return_timestamps: false
      });
      const elapsedMs = Math.round(performance.now() - start);
      const text = (output?.text || '').trim();
      self.postMessage({ type: 'result', requestId, text, elapsedMs, device: activeDevice });
    } catch (err) {
      self.postMessage({ type: 'error', requestId, error: err?.message || String(err) });
    }
  }
});
