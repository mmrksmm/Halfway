import { suggestReplies } from './engine/fallback.js';
import { buildMessages } from './engine/context.js';
import { parseReplies } from './engine/parse.js';
import { mergeReplies } from './engine/merge.js';
import { filterReplies } from './engine/quality.js';
import { remember, recall, forgetAll, learnedCount } from './engine/memory.js';
import { choicesIn } from './engine/choice.js';
import { CATEGORIES, VOCAB, categoryOf } from './engine/vocab.js';
import * as llm from './engine/llm.js';
import { speak, englishVoices, onVoicesChanged, createListener } from './speech.js';
import {
  NATURAL_VOICES, loadNaturalVoice, naturalVoiceReady, synthesize, play, stop as stopNatural, unlockAudio,
} from './voice/natural.js';
import { createAudioCache } from './voice/cache.js';
import { createVoiceStore } from './voice/store.js';
import {
  loadProfile, saveProfile, loadSettings, saveSettings, STYLE_OPTIONS, AVATAR_COLORS,
  introSeen, markIntroSeen, resetAll, loadMemory, saveMemory,
} from './profile.js';

// ---------- helpers ----------
const $ = (id) => document.getElementById(id);
function el(tag, props = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v;
    else if (k === 'style') n.style.cssText = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c != null) n.append(c);
  return n;
}
const ICON = {
  speaker: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  trash: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
};
const CAT_COLOR = {
  feelings: 'var(--cat-feel)', body: 'var(--cat-thing)', actions: 'var(--cat-action)', things: 'var(--cat-thing)',
  places: 'var(--cat-place)', people: 'var(--cat-people)', other: 'var(--cat-other)',
};
const DOT_COLOR = {
  feelings: 'var(--dot-feel)', body: 'var(--dot-thing)', actions: 'var(--dot-action)', things: 'var(--dot-thing)',
  places: 'var(--dot-place)', people: 'var(--dot-people)',
};
const initials = (name) => (/^dr\.?\s/i.test(name || '') ? 'Dr' : (name || '?').trim().charAt(0).toUpperCase());

// ---------- state ----------
const state = {
  profile: loadProfile(),
  settings: loadSettings(),
  memory: loadMemory(),
  partnerId: null,
  heard: '',
  hints: [],
  tab: 'feelings',
  replies: [],
  history: [],
  ai: { status: 'off', progress: 0, text: '' },
  voice: { status: 'off', progress: 0, text: '' },
  pendingModel: '',
};

// ---------- voice ----------
const QUICK = () => [...document.querySelectorAll('.quick-btn')].map((b) => b.dataset.say);
const URGENT = () => [...document.querySelectorAll('[data-urgent]')].map((b) => b.dataset.urgent);
// Everything that should sound natural right away, most needed first.
const toPrepare = () => [...state.replies.map((r) => r.text), ...QUICK(), ...URGENT()];
const audioCache = createAudioCache({
  synthesize: (text) => synthesize(text, { voice: state.settings.naturalVoice, speed: state.settings.rate }),
  limit: 40,
  store: createVoiceStore(() => `${state.settings.naturalVoice}|${state.settings.rate}`),
});
const useNatural = () => state.settings.voiceEngine === 'natural' && naturalVoiceReady();
const sleep = (ms) => new Promise((resolve) => setTimeout(() => resolve(null), ms));

// The person's voice is part of who they are, so every phrase uses the same
// natural voice. A phrase that is not ready yet waits a moment (the card and
// the banner show it is coming); the device voice is only a fallback for when
// the natural voice is not available at all.
let sayTurn = 0;
async function say(text, { urgent = false, onWait = null } = {}) {
  const turn = ++sayTurn;
  unlockAudio();
  stopNatural();
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();

  // Voice model still starting up (fast when cached): give it a few seconds.
  if (state.settings.voiceEngine === 'natural' && state.voice.status === 'loading') {
    onWait?.();
    await Promise.race([loadNaturalVoice(), sleep(4000)]).catch(() => null);
  }
  if (useNatural()) {
    try {
      if (!audioCache.has(text)) onWait?.();
      const audio = await audioCache.get(text);
      if (turn !== sayTurn) return; // something newer was tapped meanwhile
      document.body.dataset.lastVoice = 'natural';
      await play(audio);
      return;
    } catch (e) {
      console.warn('Natural voice failed, using the device voice.', e);
    }
  }
  if (turn !== sayTurn) return;
  document.body.dataset.lastVoice = 'device';
  speak(text, voiceOptions(urgent ? { volume: 1 } : {}));
}

function prepareAudio(texts) {
  if (!useNatural()) return;
  // While settings are open, the Test voice phrase is prepared first.
  audioCache.prepare($('settingsDlg').open ? [testPhrase(), ...texts] : texts);
}

const testPhrase = () => `Hi, I'm ${state.profile.name || 'here'}. This is my voice.`;

async function testVoice() {
  const btn = $('testVoice');
  if (state.settings.voiceEngine === 'natural' && !naturalVoiceReady()) {
    btn.textContent = state.voice.status === 'error' ? 'Natural voice unavailable' : 'Voice still downloading…';
    setTimeout(() => { btn.textContent = 'Test voice'; }, 2500);
    if (state.voice.status !== 'error') return;
  }
  try {
    await say(testPhrase(), {
      onWait: () => {
        btn.disabled = true;
        btn.textContent = 'Preparing the voice…';
      },
    });
  } finally {
    btn.disabled = false;
    btn.textContent = 'Test voice';
  }
}

function startNaturalVoice() {
  if (state.settings.voiceEngine !== 'natural' || state.voice.status === 'loading' || naturalVoiceReady()) return;
  state.voice = { status: 'loading', progress: 0, text: '' };
  renderVoiceStatus();
  loadNaturalVoice((progress) => {
    state.voice.progress = progress;
    renderVoiceStatus();
  })
    .then(() => {
      state.voice = { status: 'ready', progress: 1, text: '' };
      prepareAudio(toPrepare());
    })
    .catch((e) => {
      state.voice = { status: 'error', progress: 0, text: String(e?.message || e) };
    })
    .finally(renderVoiceStatus);
}

function voiceChanged() {
  saveSettings(state.settings);
  audioCache.clear();
  startNaturalVoice();
  prepareAudio(toPrepare());
}
state.partnerId = state.profile.people[0]?.id ?? null;
const partner = () => state.profile.people.find((p) => p.id === state.partnerId) || null;
const context = () => ({ profile: state.profile, partner: partner(), heard: state.heard, hints: state.hints, history: state.history });

// ---------- suggestions ----------
// Every change of what is on screen (hints, what was heard, partner) gets a
// new version; an AI answer is only shown if it belongs to the current one.
let contextVersion = 0;
let aiTimer = null;
let aiBusy = false;
let aiQueued = null;

// What the other person said can be long: let the field grow instead of cutting it off.
function fitHeard() {
  const el = $('heardInput');
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
}

// "Coffee or tea?" turns Yes / No into the two options, one tap each.
function renderQuick() {
  const options = choicesIn(state.heard);
  const [yes, no] = document.querySelectorAll('.quick-btn.yes, .quick-btn.no');
  const set = (btn, label, say) => {
    btn.textContent = label;
    btn.dataset.say = say;
    btn.setAttribute('aria-label', `Say: ${say}`);
  };
  if (options) {
    set(yes, options[0], `${options[0]}.`);
    set(no, options[1], `${options[1]}.`);
  } else {
    set(yes, 'Yes', 'Yes.');
    set(no, 'No', 'No.');
  }
  document.querySelector('.quick').classList.toggle('choice', !!options);
}

function refresh() {
  const version = ++contextVersion;
  fitHeard();
  renderQuick();
  const ctx = context();
  const instant = withUsual(ctx, suggestReplies(ctx));
  state.replies = mergeReplies([], instant);
  renderReplies();
  if (llm.isReady()) {
    clearTimeout(aiTimer);
    if (aiBusy) llm.interrupt(); // that answer is already out of date
    // Wait for a pause in tapping: the start of a model run cannot be
    // interrupted, so one request for "coffee + tea" beats two half-finished ones.
    aiTimer = setTimeout(() => askModel(ctx, instant, version), 700);
  }
}

// A sentence the person keeps choosing for these hints comes first: it is
// their own wording, learned on this device.
function withUsual(ctx, instant) {
  const usual = recall(state.memory, {
    hints: state.hints, partner: partner()?.name || '', people: state.profile.people || [],
  });
  return usual ? [usual, ...instant] : instant;
}

const AI_TIMEOUT_MS = 20000;

async function askModel(ctx, instant, version) {
  if (version !== contextVersion) return;
  if (aiBusy) {
    aiQueued = [ctx, instant, version];
    llm.interrupt();
    return;
  }
  aiBusy = true;
  audioCache.pause();
  $('thinking').hidden = false;
  try {
    // Show each AI reply as soon as its line is finished, not after all three.
    let shown = '';
    const show = (ai) => {
      const key = ai.map((r) => r.text).join('|');
      if (version !== contextVersion || !ai.length || key === shown) return;
      shown = key;
      state.replies = mergeReplies(ai, instant);
      renderReplies();
    };
    // A model too slow for this device must never block the conversation:
    // stop it and keep the instant suggestions that are already on screen.
    const guard = setTimeout(() => {
      llm.interrupt();
      state.ai.text = 'This model is slow on this device. The Light model is recommended.';
    }, AI_TIMEOUT_MS);
    const raw = await llm.complete(buildMessages(ctx), (text) => {
      show(filterReplies(parseReplies(text, { complete: false }), ctx));
    });
    clearTimeout(guard);
    show(filterReplies(parseReplies(raw), ctx));
  } catch (e) {
    console.warn('On-device model failed, keeping instant suggestions.', e);
    // The GPU can be lost (low memory, sleep, driver reset): say so honestly
    // and carry on with instant suggestions instead of failing every request.
    if (/device was lost|disposed|GPUDevice/i.test(String(e?.message || e))) {
      await llm.unloadModel();
      state.ai = { status: 'error', progress: 0, text: 'The graphics card stopped responding. Reload the page to try again.' };
      renderEngine();
    }
  } finally {
    aiBusy = false;
    const next = aiQueued;
    aiQueued = null;
    if (next && next[2] === contextVersion) {
      askModel(...next);
    } else {
      $('thinking').hidden = true;
      audioCache.resume();
    }
  }
}

// ---------- speaking ----------
let toastTimer = null;
function toast(text) {
  const box = $('said');
  box.replaceChildren(el('span', { html: ICON.speaker }), el('span', {}, text), el('span', { class: 'said-wait' }, 'voice coming…'));
  box.classList.remove('waiting');
  box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 2600);
}

// Shows the phrase while it is spoken, with a "voice coming" hint while the
// natural voice is still preparing it.
function speakAloud(text, options = {}) {
  const box = $('said');
  toast(text);
  return say(text, {
    ...options,
    onWait: () => {
      box.classList.add('waiting');
      clearTimeout(toastTimer);
    },
  }).finally(() => {
    box.classList.remove('waiting');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove('show'), 1500);
  });
}

function voiceOptions(extra = {}) {
  return { voiceURI: state.settings.voiceURI, rate: state.settings.rate, ...extra };
}

function sayInConversation(text, node) {
  node?.classList.add('speaking');
  speakAloud(text);
  state.memory = remember(state.memory, { hints: state.hints, text, partner: partner()?.name || '' });
  saveMemory(state.memory);
  if (state.heard.trim()) state.history.push({ who: 'them', text: state.heard.trim() });
  state.history.push({ who: 'me', text });
  state.history = state.history.slice(-12);
  state.heard = '';
  $('heardInput').value = '';
  fitHeard();
  state.hints = [];
  renderHints();
  setTimeout(refresh, 700);
}

// ---------- rendering ----------
function renderPartners() {
  const list = $('partners');
  const people = [...state.profile.people.filter((p) => p.name.trim()), { id: null, name: 'Someone' }];
  list.replaceChildren(
    ...people.map((p, i) =>
      el('button', {
        class: 'partner', type: 'button', 'aria-pressed': String(state.partnerId === p.id),
        onClick: () => { state.partnerId = p.id; renderPartners(); renderHeardLabel(); refresh(); },
      },
      el('span', { class: 'avatar', style: `background:${p.id ? AVATAR_COLORS[i % AVATAR_COLORS.length] : 'var(--cat-other)'}` }, p.id ? initials(p.name) : '?'),
      p.name),
    ),
  );
}

function renderHeardLabel() {
  $('heardLabel').textContent = `${partner()?.name || 'They'} said`;
}

function renderReplies() {
  const aiCount = state.replies.filter((r) => r.source === 'ai').length;
  const usesAI = aiCount > 0;
  const src = $('sourceLabel');
  src.textContent = aiCount === state.replies.length ? 'On-device AI · private'
    : usesAI ? 'On-device AI + instant' : 'Instant suggestions';
  src.classList.toggle('ai', usesAI);
  $('replies').replaceChildren(
    ...state.replies.map((r) => {
      const btn = el('button', { class: 'reply', type: 'button', 'aria-label': `Say: ${r.text}` },
        el('span', { class: 'tone' }, el('span', { class: 'tone-name' }, r.tone), r.source === 'ai' ? el('span', { class: 'ai-tag' }, 'AI') : null),
        el('span', { class: 'text' }, r.text),
        el('span', { class: 'say', html: `${ICON.speaker}<span>Tap to say</span>` }),
      );
      btn.addEventListener('click', () => sayInConversation(r.text, btn));
      return btn;
    }),
  );
  prepareAudio(toPrepare());
}

function renderVoiceStatus() {
  if (!$('settingsDlg').open) return;
  const natural = state.settings.voiceEngine === 'natural';
  $('voiceEngines').replaceChildren(
    ...[
      ['natural', 'Natural voice', 'Sounds like a real person. Downloads about 90 MB once, then works offline.'],
      ['system', 'Device voice', 'Built into this device. Instant, but sounds robotic.'],
    ].map(([id, title, note]) =>
      el('button', {
        class: 'model', type: 'button', role: 'radio', 'aria-checked': String(state.settings.voiceEngine === id),
        onClick: () => { state.settings.voiceEngine = id; voiceChanged(); renderVoiceStatus(); },
      }, el('strong', {}, title), el('span', {}, note)),
    ),
  );
  $('naturalBox').hidden = !natural;
  $('systemBox').hidden = natural;
  const { status, progress, text } = state.voice;
  $('voiceProgress').hidden = status !== 'loading';
  $('voiceBar').style.width = `${Math.round(progress * 100)}%`;
  $('voiceStatus').textContent =
    status === 'loading' ? `Downloading the voice… ${Math.round(progress * 100)}%` :
    status === 'ready' ? 'Ready. Phrases on screen are prepared in advance, so they play instantly.' :
    status === 'error' ? `Could not load the natural voice (${text}). The device voice is used instead.` : '';
}

function wordsFor(tab) {
  if (tab === 'people') return [...state.profile.people.map((p) => p.name).filter(Boolean), ...VOCAB.people];
  return VOCAB[tab] || [];
}

function toggleHint(word) {
  const w = word.trim();
  if (!w) return;
  const i = state.hints.findIndex((h) => h.toLowerCase() === w.toLowerCase());
  if (i >= 0) state.hints.splice(i, 1);
  else state.hints = [...state.hints, w].slice(-4);
  renderHints();
  refresh();
}

function renderHints() {
  const colorOf = (w) => CAT_COLOR[categoryOf(w, state.profile, partner())];
  $('chosen').replaceChildren(
    ...state.hints.map((h) =>
      el('button', { class: 'chip', type: 'button', style: `background:${colorOf(h)}`, 'aria-label': `Remove hint ${h}`, onClick: () => toggleHint(h) },
        h, el('span', { html: ICON.x })),
    ),
  );
  $('clearHints').hidden = state.hints.length === 0;

  $('tabs').replaceChildren(
    ...CATEGORIES.map((c) =>
      el('button', {
        class: 'tab', type: 'button', role: 'tab', 'aria-selected': String(state.tab === c.id),
        onClick: () => { state.tab = c.id; renderHints(); },
      }, el('span', { class: 'swatch', style: `background:${DOT_COLOR[c.id]}` }), c.label),
    ),
  );

  const selected = new Set(state.hints.map((h) => h.toLowerCase()));
  $('tiles').replaceChildren(
    ...wordsFor(state.tab).map((w) =>
      el('button', {
        class: 'tile', type: 'button', style: `background:${CAT_COLOR[state.tab]}`,
        'aria-pressed': String(selected.has(w.toLowerCase())), onClick: () => toggleHint(w),
      }, w),
    ),
    el('button', { class: 'tile type', type: 'button', onClick: openWordDialog }, 'A B C'),
  );
}

function renderEngine() {
  const pill = $('engineBtn');
  const { status, progress } = state.ai;
  pill.dataset.state = status;
  $('engineLabel').textContent =
    status === 'ready' ? 'On-device AI' :
    status === 'loading' ? `AI loading ${Math.round(progress * 100)}%` :
    status === 'error' ? 'AI unavailable' : 'Instant mode';
  $('engineShort').textContent =
    status === 'ready' ? 'AI' : status === 'loading' ? `${Math.round(progress * 100)}%` : status === 'error' ? 'AI off' : 'Instant';
  pill.setAttribute('aria-label', `Suggestion engine: ${$('engineLabel').textContent}. Open settings.`);
  if ($('settingsDlg').open) renderAISettings();
}

// ---------- settings ----------
function persistProfile() {
  saveProfile(state.profile);
  if (!state.profile.people.some((p) => p.id === state.partnerId)) state.partnerId = state.profile.people[0]?.id ?? null;
  renderPartners();
  renderHeardLabel();
  renderHints();
  refresh();
}

function renderStyles() {
  $('pStyles').replaceChildren(
    ...STYLE_OPTIONS.map((s) =>
      el('button', {
        class: 'toggle-chip', type: 'button', 'aria-pressed': String(state.profile.styles.includes(s)),
        onClick: () => {
          const has = state.profile.styles.includes(s);
          state.profile.styles = has ? state.profile.styles.filter((x) => x !== s) : [...state.profile.styles, s];
          renderStyles();
          persistProfile();
        },
      }, s),
    ),
  );
}

function renderPeople() {
  $('peopleList').replaceChildren(
    ...state.profile.people.map((p, i) => {
      const bind = (key, label, cls = '') =>
        el('input', {
          class: `field ${cls}`, type: 'text', value: p[key] || '', placeholder: label, 'aria-label': `${label} for person ${i + 1}`,
          onInput: (e) => { p[key] = e.target.value; persistProfile(); },
        });
      return el('div', { class: 'person-row' },
        bind('name', 'Name'), bind('relation', 'Who they are'), bind('note', 'How to talk to them', 'note'),
        el('button', {
          class: 'icon-btn', type: 'button', 'aria-label': `Remove ${p.name || 'person'}`, html: ICON.trash,
          onClick: () => { state.profile.people.splice(i, 1); renderPeople(); persistProfile(); },
        }),
      );
    }),
  );
}

function renderVoices() {
  const select = $('voiceSelect');
  const voices = englishVoices();
  select.replaceChildren(
    el('option', { value: '' }, voices.length ? 'Automatic' : 'Browser default'),
    ...voices.map((v) => el('option', { value: v.voiceURI, selected: v.voiceURI === state.settings.voiceURI }, `${v.name}${v.localService ? '' : ' (online)'}`)),
  );
  $('naturalSelect').replaceChildren(
    ...NATURAL_VOICES.map((v) => el('option', { value: v.id, selected: v.id === state.settings.naturalVoice }, `${v.label} · ${v.note}`)),
  );
  renderVoiceStatus();
}

function selectedModel() {
  return state.pendingModel || state.settings.model || llm.MODELS[0].id;
}

function renderAISettings() {
  const gpu = llm.hasWebGPU();
  $('gpuWarn').hidden = gpu;
  const chosen = selectedModel();
  $('modelList').replaceChildren(
    ...llm.MODELS.map((m) =>
      el('button', {
        class: 'model', type: 'button', role: 'radio', 'aria-checked': String(m.id === chosen), disabled: !gpu,
        onClick: () => { state.pendingModel = m.id; renderAISettings(); },
      }, el('strong', {}, `${m.label} · ${m.size}`), el('span', {}, m.note)),
    ),
  );
  const { status, progress, text } = state.ai;
  $('aiProgress').hidden = status !== 'loading';
  $('aiBar').style.width = `${Math.round(progress * 100)}%`;
  const btn = $('aiLoad');
  const active = status === 'ready' && llm.loadedModel() === chosen;
  const cached = cachedModels.has(chosen);
  btn.disabled = !gpu || status === 'loading' || active;
  btn.textContent = status === 'loading' ? 'Getting ready…' : active ? 'On ✓' : cached ? 'Turn on' : 'Download and turn on';
  $('aiOff').hidden = status !== 'ready';
  $('aiStatus').textContent =
    status === 'loading' ? text :
    status === 'error' ? `Could not start the model: ${text}` :
    active ? (text || 'Running on this device. Suggestions marked AI come from it.') :
    cached ? 'Already downloaded. Turning it on takes a few seconds.' :
    'Not downloaded yet. Instant suggestions are used meanwhile.';
  // Learn which models are already on this device, then redraw once.
  if (gpu && !cacheChecked.has(chosen)) {
    cacheChecked.add(chosen);
    llm.isCached(chosen).then((yes) => {
      if (yes) cachedModels.add(chosen);
      if ($('settingsDlg').open) renderAISettings();
    });
  }
}
const cachedModels = new Set();
const cacheChecked = new Set();

async function startModel(id) {
  if (!llm.hasWebGPU()) return;
  state.ai = { status: 'loading', progress: 0, text: 'Starting…' };
  renderEngine();
  try {
    await llm.loadModel(id, ({ progress, text }) => {
      state.ai.progress = progress;
      state.ai.text = text;
      renderEngine();
    });
    state.ai.text = 'Warming up…';
    renderEngine();
    await llm.warmUp();
    cachedModels.add(id);
    state.settings.model = id;
    state.pendingModel = '';
    saveSettings(state.settings);
    state.ai = { status: 'ready', progress: 1, text: '' };
    refresh();
  } catch (e) {
    state.ai = { status: 'error', progress: 0, text: String(e?.message || e) };
  }
  renderEngine();
}

function openSettings(scrollToAI = false) {
  const p = state.profile;
  $('pName').value = p.name || '';
  $('pAbout').value = p.about || '';
  $('pSayings').value = (p.sayings || []).join(', ');
  $('rateInput').value = state.settings.rate;
  $('rateValue').textContent = `${state.settings.rate.toFixed(2)}×`;
  renderStyles();
  renderPeople();
  renderVoices();
  renderAISettings();
  $('settingsDlg').showModal();
  renderLearned();
  renderVoiceStatus();
  prepareAudio(toPrepare());
  if (scrollToAI) $('aiSection').scrollIntoView({ block: 'start' });
}

function renderLearned() {
  const n = learnedCount(state.memory);
  $('learnedNote').textContent = n
    ? `Halfway has learned ${n} sentence${n === 1 ? '' : 's'} ${state.profile.name || 'this person'} chooses often. They come first, marked “Your usual”, when the same words are tapped again.`
    : `When ${state.profile.name || 'this person'} chooses the same sentence twice for the same words, Halfway learns it and offers it first next time. Only on this device.`;
  $('forgetLearned').hidden = !n;
}

function openWordDialog() {
  $('wordInput').value = '';
  $('wordDlg').showModal();
  $('wordInput').focus();
}

// ---------- wiring ----------
function wire() {
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));

  const heard = $('heardInput');
  let heardTimer = null;
  heard.addEventListener('input', () => {
    state.heard = heard.value.replace(/\n/g, ' ');
    fitHeard();
    clearTimeout(heardTimer);
    heardTimer = setTimeout(refresh, 380);
  });
  heard.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); clearTimeout(heardTimer); refresh(); heard.blur(); }
  });
  $('heardClear').addEventListener('click', () => { state.heard = ''; heard.value = ''; refresh(); });
  window.addEventListener('resize', fitHeard);

  const mic = $('micBtn');
  const listener = createListener({
    onText: (text, isFinal) => {
      state.heard = text;
      heard.value = text;
      if (isFinal) refresh();
    },
    onState: (s, err) => {
      const on = s === 'listening';
      mic.setAttribute('aria-pressed', String(on));
      $('micLabel').textContent = on ? 'Listening…' : 'Listen';
      if (s === 'error' && err !== 'no-speech' && err !== 'aborted') toast('Voice input is not available here. Type instead.');
    },
  });
  if (listener) {
    mic.addEventListener('click', () => (mic.getAttribute('aria-pressed') === 'true' ? listener.stop() : listener.start()));
  } else {
    mic.disabled = true;
    mic.title = 'This browser has no speech recognition. Type what they said instead.';
  }

  $('clearHints').addEventListener('click', () => { state.hints = []; renderHints(); refresh(); });
  document.querySelectorAll('.quick-btn').forEach((b) => b.addEventListener('click', () => sayInConversation(b.dataset.say, null)));

  $('urgentBtn').addEventListener('click', () => $('urgentDlg').showModal());
  document.querySelectorAll('[data-urgent]').forEach((b) =>
    b.addEventListener('click', () => speakAloud(b.dataset.urgent, { urgent: true })),
  );

  $('wordForm').addEventListener('submit', () => toggleHint($('wordInput').value));

  $('settingsBtn').addEventListener('click', () => openSettings(false));
  $('engineBtn').addEventListener('click', () => openSettings(true));
  $('pName').addEventListener('input', (e) => { state.profile.name = e.target.value; persistProfile(); });
  $('pAbout').addEventListener('input', (e) => { state.profile.about = e.target.value; persistProfile(); });
  $('pSayings').addEventListener('input', (e) => {
    state.profile.sayings = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
    persistProfile();
  });
  $('addPerson').addEventListener('click', () => {
    state.profile.people.push({ id: `p${Date.now()}`, name: '', relation: '', note: '' });
    renderPeople();
    $('peopleList').lastElementChild?.querySelector('input')?.focus();
  });
  $('voiceSelect').addEventListener('change', (e) => { state.settings.voiceURI = e.target.value; saveSettings(state.settings); });
  $('naturalSelect').addEventListener('change', (e) => { state.settings.naturalVoice = e.target.value; voiceChanged(); });
  $('rateInput').addEventListener('input', (e) => {
    state.settings.rate = Number(e.target.value);
    $('rateValue').textContent = `${state.settings.rate.toFixed(2)}×`;
  });
  $('rateInput').addEventListener('change', voiceChanged);
  $('testVoice').addEventListener('click', testVoice);
  $('aiLoad').addEventListener('click', () => startModel(selectedModel()));
  $('aiOff').addEventListener('click', async () => {
    await llm.unloadModel();
    state.settings.model = '';
    saveSettings(state.settings);
    state.ai = { status: 'off', progress: 0, text: '' };
    renderEngine();
    renderAISettings();
    refresh();
  });
  $('resetAll').addEventListener('click', () => { resetAll(); location.reload(); });
  $('forgetLearned').addEventListener('click', () => {
    state.memory = forgetAll();
    saveMemory(state.memory);
    renderLearned();
    refresh();
  });
  onVoicesChanged(() => { if ($('settingsDlg').open) renderVoices(); });

  $('introTry').addEventListener('click', () => {
    state.partnerId = state.profile.people[0]?.id ?? null;
    state.heard = 'How did you sleep last night?';
    heard.value = state.heard;
    $('introDlg').close();
    renderPartners();
    renderHeardLabel();
    refresh();
  });
  $('introDlg').addEventListener('close', markIntroSeen);
}

async function autoStartModel() {
  const id = state.settings.model;
  if (!id || !llm.hasWebGPU()) return;
  if (await llm.isCached(id)) startModel(id);
}

// Demo links open a ready-made scene, e.g. for judges or the demo video:
// ?heard=How%20did%20you%20sleep%3F&hints=bad,leg&partner=Anna&tab=body&open=urgent
function applyDemoLink() {
  const q = new URLSearchParams(location.search);
  if (![...q.keys()].length) return false;
  const partnerName = q.get('partner');
  if (partnerName) {
    const p = state.profile.people.find((x) => x.name.toLowerCase() === partnerName.toLowerCase() || x.id === partnerName);
    if (p) state.partnerId = p.id;
  }
  if (q.get('heard')) {
    state.heard = q.get('heard');
    $('heardInput').value = state.heard;
  }
  if (q.get('hints')) state.hints = q.get('hints').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 4);
  if (q.get('tab') && CATEGORIES.some((c) => c.id === q.get('tab'))) state.tab = q.get('tab');
  // For stills in the demo video: show a reply as being spoken (?speaking=1..3).
  const speaking = Number(q.get('speaking'));
  if (speaking >= 1 && speaking <= 3) {
    requestAnimationFrame(() => {
      const card = $('replies').children[speaking - 1];
      if (!card) return;
      card.classList.add('speaking');
      toast(card.querySelector('.text').textContent);
      clearTimeout(toastTimer);
    });
  }
  return q.get('open') || true;
}

function init() {
  wire();
  const demo = applyDemoLink();
  renderPartners();
  renderHeardLabel();
  renderHints();
  renderEngine();
  refresh();
  if (demo === 'urgent') $('urgentDlg').showModal();
  else if (demo === 'settings') openSettings(false);
  else if (demo === 'intro' || (!demo && !introSeen())) $('introDlg').showModal();
  startNaturalVoice();
  autoStartModel();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

init();
