// Speaking (text-to-speech) and listening (speech-to-text) in the browser.

export const canSpeak = () => 'speechSynthesis' in window;

export function englishVoices() {
  if (!canSpeak()) return [];
  return speechSynthesis
    .getVoices()
    .filter((v) => /^en(-|_|$)/i.test(v.lang))
    .sort((a, b) => Number(b.localService) - Number(a.localService) || a.name.localeCompare(b.name));
}

export function onVoicesChanged(cb) {
  if (!canSpeak()) return;
  speechSynthesis.addEventListener('voiceschanged', cb);
}

export function speak(text, { voiceURI = '', rate = 1, volume = 1 } = {}) {
  if (!canSpeak() || !text) return Promise.resolve(false);
  return new Promise((resolve) => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voice = speechSynthesis.getVoices().find((v) => v.voiceURI === voiceURI) || englishVoices()[0];
    if (voice) u.voice = voice;
    u.lang = voice?.lang || 'en-US';
    u.rate = rate;
    u.volume = volume;
    const done = (ok) => () => resolve(ok);
    u.onend = done(true);
    u.onerror = done(false);
    speechSynthesis.speak(u);
    setTimeout(done(true), 20000);
  });
}

export function createListener({ onText, onState }) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const rec = new SR();
  rec.lang = 'en-US';
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  rec.onresult = (e) => {
    let text = '';
    for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
    onText(text.trim(), e.results[e.results.length - 1].isFinal);
  };
  rec.onstart = () => onState('listening');
  rec.onend = () => onState('idle');
  rec.onerror = (e) => onState('error', e.error);
  return {
    start() {
      try {
        rec.start();
      } catch {
        // already started
      }
    },
    stop() {
      try {
        rec.stop();
      } catch {
        // not running
      }
    },
  };
}
