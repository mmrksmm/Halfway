// Natural neural voice (Kokoro, 82M parameters) running in a worker.
// The model (~90 MB) downloads once and is then cached by the browser.
import { KokoroTTS } from 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js';

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
let tts = null;

self.onmessage = async ({ data }) => {
  const { id, type } = data;
  try {
    if (type === 'load') {
      if (!tts) {
        tts = await KokoroTTS.from_pretrained(MODEL, {
          dtype: data.device === 'webgpu' ? 'fp32' : 'q8',
          device: data.device || 'wasm',
          progress_callback: (p) => {
            if (p.status === 'progress' && /\.onnx/.test(p.file || '')) {
              self.postMessage({ type: 'progress', progress: (p.progress || 0) / 100 });
            }
          },
        });
      }
      self.postMessage({ id, ok: true });
    } else if (type === 'speak') {
      const audio = await tts.generate(data.text, { voice: data.voice, speed: data.speed });
      const pcm = audio.audio;
      self.postMessage({ id, ok: true, pcm, rate: audio.sampling_rate }, [pcm.buffer]);
    }
  } catch (e) {
    self.postMessage({ id, ok: false, error: String(e?.message || e) });
  }
};
