// The person's profile and app settings. Stored only on this device.

const PROFILE_KEY = 'halfway.profile.v1';
const SETTINGS_KEY = 'halfway.settings.v1';
const INTRO_KEY = 'halfway.introSeen.v1';
const MEMORY_KEY = 'halfway.memory.v1';

export const STYLE_OPTIONS = ['Jokes a lot', 'Short and direct', 'Warm', 'Very polite', 'Formal', 'Swears sometimes'];

export const AVATAR_COLORS = ['var(--cat-people)', 'var(--cat-place)', 'var(--cat-action)', 'var(--cat-feel)', 'var(--cat-thing)'];

export function demoProfile() {
  return {
    name: 'Daniel',
    about: 'Retired football coach, 67. Loves his garden and bad puns. Had a stroke in March.',
    styles: ['Jokes a lot', 'Short and direct'],
    sayings: ['no worries'],
    people: [
      { id: 'anna', name: 'Anna', relation: 'wife', note: 'warm, teasing' },
      { id: 'max', name: 'Max', relation: 'son', note: 'football, video games' },
      { id: 'lee', name: 'Dr. Lee', relation: 'neurologist', note: 'clear, factual' },
    ],
  };
}

export function defaultSettings() {
  return { voiceURI: '', rate: 0.95, model: '', voiceEngine: 'natural', naturalVoice: 'am_michael' };
}

function read(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage may be blocked (private window); the app still works for this session
  }
}

export const loadProfile = () => ({ ...demoProfile(), ...(read(PROFILE_KEY) || {}) });
export const saveProfile = (p) => write(PROFILE_KEY, p);
export const loadSettings = () => ({ ...defaultSettings(), ...(read(SETTINGS_KEY) || {}) });
export const saveSettings = (s) => write(SETTINGS_KEY, s);
export const loadMemory = () => read(MEMORY_KEY) || { entries: [] };
export const saveMemory = (m) => write(MEMORY_KEY, m);
export const introSeen = () => read(INTRO_KEY) === true;
export const markIntroSeen = () => write(INTRO_KEY, true);
export function resetAll() {
  try {
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(INTRO_KEY);
    localStorage.removeItem(MEMORY_KEY);
  } catch {
    // ignore
  }
}
