const TARGET_SAMPLE_RATE = 16000;

export class WhisperOfflineEngine {
  constructor({ onStatus, onProgress, onReady, onError } = {}) {
    this.onStatus = onStatus || (() => {});
    this.onProgress = onProgress || (() => {});
    this.onReady = onReady || (() => {});
    this.onError = onError || (() => {});
    this.worker = null;
    this.ready = false;
    this.device = null;
    this._pending = new Map();
    this._reqId = 0;
  }

  _initWorker() {
    if (this.worker) return;
    this.worker = new Worker('./js/whisper-worker.js', { type: 'module' });
    this.worker.addEventListener('message', (event) => {
      const { type, progress, device, message, requestId, text, elapsedMs, error } = event.data || {};
      if (type === 'status') {
        this.onStatus(message);
      } else if (type === 'progress') {
        this.onProgress(progress);
      } else if (type === 'ready') {
        this.ready = true;
        this.device = device;
        this.onReady(device);
      } else if (type === 'result') {
        const pending = this._pending.get(requestId);
        if (pending) {
          this._pending.delete(requestId);
          pending.resolve({ text, elapsedMs, device });
        }
      } else if (type === 'error') {
        const pending = this._pending.get(requestId);
        if (pending) {
          this._pending.delete(requestId);
          pending.reject(new Error(error));
        } else {
          this.onError(new Error(error));
        }
      }
    });
  }

  preload() {
    this._initWorker();
    if (!this.ready) {
      this.worker.postMessage({ type: 'load' });
    }
  }

  async decodeTo16kHzMono(audioBlob) {
    const arrayBuffer = await audioBlob.arrayBuffer();
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)({
      sampleRate: TARGET_SAMPLE_RATE
    });
    try {
      const decoded = await audioCtx.decodeAudioData(arrayBuffer);
      const channel = decoded.getChannelData(0);
      // Copy buffer so it can be safely transferred to the Worker
      return new Float32Array(channel);
    } finally {
      await audioCtx.close().catch(() => {});
    }
  }

  async transcribe(audioBlob) {
    this._initWorker();
    const float32Audio = await this.decodeTo16kHzMono(audioBlob);
    const requestId = ++this._reqId;

    return new Promise((resolve, reject) => {
      this._pending.set(requestId, { resolve, reject });
      this.worker.postMessage(
        { type: 'transcribe', requestId, audio: float32Audio },
        [float32Audio.buffer]
      );
    });
  }
}
