import { DEFAULT_PROFILES } from './data.js';
import { bnToEnDigits, enToBnDigits } from './normalizer.js';
import { parseVoiceInput } from './parser.js';
import { calculateWithProfile } from './engine.js';
import { formatMoney, formatMemoText } from './formatter.js';
import { WhisperOfflineEngine } from './whisper-engine.js';
import { saveHistory, loadHistory, clearHistory } from './db.js';
import { downloadMemoImage, printMemoPdf } from './memo-export.js';
import { initClientController } from './client-controller.js';
import { initAnalysisController } from './analysis-controller.js';

const STORAGE_KEY = 'bangla_voice_calc_profiles_v2';
const REMOVED_PROFILE_IDS = new Set(['saf_kabla_urban', 'free_mode']);

function loadProfiles() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        const filtered = parsed.filter(p => !REMOVED_PROFILE_IDS.has(p.id));
        if (filtered.length > 0) {
          if (filtered.length !== parsed.length) saveProfiles(filtered);
          return filtered;
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return [...DEFAULT_PROFILES];
}

function saveProfiles(profiles) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
}

let profiles = loadProfiles();
let lastResult = null;

const profileSelect = document.getElementById('profileSelect');
const activeRulePreview = document.getElementById('activeRulePreview');
const viewCalcBtn = document.getElementById('viewCalcBtn');
const viewDashBtn = document.getElementById('viewDashBtn');
const viewAnalysisBtn = document.getElementById('viewAnalysisBtn');
const calculatorView = document.getElementById('calculatorView');
const dashboardView = document.getElementById('dashboardView');
const analysisView = document.getElementById('analysisView');
const modeManualBtn = document.getElementById('modeManualBtn');
const modeVoiceBtn = document.getElementById('modeVoiceBtn');
const manualCard = document.getElementById('manualCard');
const voiceCard = document.getElementById('voiceCard');
const manualInputsEl = document.getElementById('manualInputs');
const manualCalcBtn = document.getElementById('manualCalcBtn');
const manualClearBtn = document.getElementById('manualClearBtn');
const voiceInput = document.getElementById('voiceInput');
const historyListEl = document.getElementById('historyList');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const voiceEngine = document.getElementById('voiceEngine');
const voiceLang = document.getElementById('voiceLang');
const micBtn = document.getElementById('micBtn');
const micLabel = document.getElementById('micLabel');
const interimPreview = document.getElementById('interimPreview');
const whisperProgressWrap = document.getElementById('whisperProgressWrap');
const whisperProgressLabel = document.getElementById('whisperProgressLabel');
const whisperProgressPct = document.getElementById('whisperProgressPct');
const whisperProgressBar = document.getElementById('whisperProgressBar');
const calcBtn = document.getElementById('calcBtn');
const clearBtn = document.getElementById('clearBtn');
const statusEl = document.getElementById('status');
const resultSection = document.getElementById('resultSection');
const resultProfileName = document.getElementById('resultProfileName');
const totalAmount = document.getElementById('totalAmount');
const breakdownList = document.getElementById('breakdownList');
const copyBtn = document.getElementById('copyBtn');
const memoImgBtn = document.getElementById('memoImgBtn');
const memoPdfBtn = document.getElementById('memoPdfBtn');
const whatsappBtn = document.getElementById('whatsappBtn');

const toggleProfileBtn = document.getElementById('toggleProfileBtn');
const profileBuilder = document.getElementById('profileBuilder');
const saveProfileBtn = document.getElementById('saveProfileBtn');
const cancelProfileBtn = document.getElementById('cancelProfileBtn');
const newProfileName = document.getElementById('newProfileName');
const newProfilePercent = document.getElementById('newProfilePercent');

function renderRulePreview() {
  const profile = profiles.find(p => p.id === profileSelect.value) || profiles[0];
  if (!activeRulePreview || !profile) return;
  activeRulePreview.innerHTML = '';
  for (const rule of profile.rules) {
    const chip = document.createElement('span');
    const isSub = rule.operation === 'SUB';
    chip.className = `rule-chip${isSub ? ' sub' : ''}`;
    chip.textContent = `${isSub ? '−' : '+'} ${rule.item}`;
    activeRulePreview.appendChild(chip);
  }
}

const VARIABLE_LABELS = {
  'মূল্য': 'দলিল মূল্য (৳)',
  'স্ট্যাম্প': 'স্ট্যাম্প (৳)',
  'রেজিফিস': 'রেজিফিস (৳)',
  'উৎসকর': 'উৎসকর (৳)',
  'জমির_পরিমাণ': 'জমির পরিমাণ (শতাংশ)',
  'স্কয়ার_ফিট': 'আয়তন (স্কয়ার ফিট)',
  'শতাংশ_দাম': 'প্রতি শতাংশের দাম (৳)',
  'খরচ': 'খরচ (৳)'
};

let manualValues = {};

function renderManualInputs(profile) {
  if (!manualInputsEl || !profile) return;
  manualInputsEl.innerHTML = '';
  const vars = profile.variables || [];

  for (const varName of vars) {
    const item = document.createElement('div');
    item.className = 'manual-item';

    const head = document.createElement('div');
    head.className = 'manual-item-head';

    const label = document.createElement('span');
    label.className = 'manual-item-label';
    label.textContent = VARIABLE_LABELS[varName] || varName;

    const bnPreview = document.createElement('span');
    bnPreview.className = 'manual-item-bn';
    const currentVal = manualValues[varName];
    bnPreview.textContent = currentVal !== undefined && currentVal !== ''
      ? enToBnDigits(String(currentVal))
      : '০';

    head.appendChild(label);
    head.appendChild(bnPreview);

    const input = document.createElement('input');
    input.type = 'text';
    input.inputMode = 'decimal';
    input.required = true;
    input.className = 'manual-input';
    input.placeholder = '0';
    input.dataset.varName = varName;
    input.value = currentVal !== undefined && currentVal !== '' ? String(currentVal) : '';

    input.addEventListener('input', () => {
      // Accept English digits (and convert Bangla if pasted), keep only numbers and one decimal point
      const raw = bnToEnDigits(input.value).replace(/[^0-9.]/g, '');
      const parts = raw.split('.');
      const cleaned = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : raw;
      if (input.value !== cleaned) input.value = cleaned;

      if (cleaned === '') {
        delete manualValues[varName];
        bnPreview.textContent = '০';
      } else {
        manualValues[varName] = Number(cleaned);
        bnPreview.textContent = enToBnDigits(cleaned);
      }
      runCalculationFromManual();
    });

    item.appendChild(head);
    item.appendChild(input);
    manualInputsEl.appendChild(item);
  }
}

function renderResult(result, warningText = '') {
  lastResult = result;
  resultProfileName.textContent = result.profile_name;
  totalAmount.textContent = formatMoney(result.total, true);
  breakdownList.innerHTML = '';

  for (const row of result.breakdown) {
    const div = document.createElement('div');
    div.className = `breakdown-row ${row.sign === '-' ? 'sub' : 'add'}`;
    if (row.bank_fee && row.bank_fee > 0) {
      div.innerHTML = `
        <div class="breakdown-label">${row.sign === '-' ? '−' : '+'} ${row.item}</div>
        <div class="breakdown-grid">
          <div class="bd-cell"><span>মূল</span><strong>${formatMoney(row.base, true)} ৳</strong></div>
          <div class="bd-cell"><span>ব্যাংক ফি</span><strong>+${formatMoney(row.bank_fee, true)} ৳</strong></div>
          <div class="bd-cell bd-total"><span>ফি সহ</span><strong>${formatMoney(row.amount, true)} ৳</strong></div>
        </div>`;
    } else {
      div.innerHTML = `
        <div class="breakdown-label">${row.sign === '-' ? '−' : '+'} ${row.item}</div>
        <div class="breakdown-grid">
          <div class="bd-cell bd-total"><span>মোট</span><strong>${formatMoney(row.amount, true)} ৳</strong></div>
        </div>`;
    }
    breakdownList.appendChild(div);
  }

  if (typeof result.total_base === 'number' && result.total_bank_fee > 0) {
    const summaryRow = document.createElement('div');
    summaryRow.className = 'breakdown-row summary-row';
    summaryRow.innerHTML = `
      <div class="breakdown-label">সর্বমোট সারসংক্ষেপ</div>
      <div class="breakdown-grid">
        <div class="bd-cell"><span>র মোট</span><strong>${formatMoney(result.total_base, true)} ৳</strong></div>
        <div class="bd-cell"><span>মোট ফি</span><strong>+${formatMoney(result.total_bank_fee, true)} ৳</strong></div>
        <div class="bd-cell bd-total"><span>ফি সহ মোট</span><strong>${formatMoney(result.total, true)} ৳</strong></div>
      </div>`;
    breakdownList.appendChild(summaryRow);
  }

  resultSection.classList.remove('hidden');
  statusEl.textContent = warningText ? `সতর্কতা: ${warningText}` : 'হিসাব সম্পন্ন হয়েছে।';
}

function runCalculationFromManual() {
  const profile = profiles.find(p => p.id === profileSelect.value) || profiles[0];
  const parsed = { variables: { ...manualValues }, free_items: [], warnings: [] };
  const result = calculateWithProfile(parsed, profile);
  renderResult(result);
}

function renderProfileOptions(selectedId) {
  profileSelect.innerHTML = '';
  for (const p of profiles) {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.profile_name;
    if (p.id === selectedId) opt.selected = true;
    profileSelect.appendChild(opt);
  }
  const active = profiles.find(p => p.id === profileSelect.value) || profiles[0];
  renderRulePreview();
  renderManualInputs(active);
}

function runCalculation() {
  const text = voiceInput.value.trim();
  const profile = profiles.find(p => p.id === profileSelect.value) || profiles[0];
  if (!text) {
    if (Object.keys(manualValues).length > 0) {
      runCalculationFromManual();
      return;
    }
    statusEl.textContent = 'অনুগ্রহ করে কিছু বলুন বা লিখুন।';
    return;
  }
  const parsed = parseVoiceInput(text, profile.variables || []);
  manualValues = { ...parsed.variables };
  renderManualInputs(profile);

  const result = calculateWithProfile(parsed, profile);
  const warningText = parsed.warnings && parsed.warnings.length > 0 ? parsed.warnings[0].reason : '';
  renderResult(result, warningText);
}

profileSelect.addEventListener('change', () => {
  const active = profiles.find(p => p.id === profileSelect.value) || profiles[0];
  renderRulePreview();
  renderManualInputs(active);
  if (voiceInput.value.trim()) {
    runCalculation();
  } else if (Object.keys(manualValues).length > 0) {
    runCalculationFromManual();
  }
});

document.querySelectorAll('.chip[data-sample]').forEach(chip => {
  chip.addEventListener('click', () => {
    const targetProfile = chip.getAttribute('data-profile');
    if (targetProfile && profiles.some(p => p.id === targetProfile)) {
      profileSelect.value = targetProfile;
      renderRulePreview();
    }
    voiceInput.value = chip.getAttribute('data-sample') || '';
    runCalculation();
  });
});

// Voice Recognition Engines: Web Speech API + Whisper Offline (Transformers.js)
const ENGINE_KEY = 'bangla_voice_calc_engine_v1';
const SAVED_ENGINE = localStorage.getItem(ENGINE_KEY);
if (voiceEngine && SAVED_ENGINE) voiceEngine.value = SAVED_ENGINE;

const LANG_KEY = 'bangla_voice_calc_lang_v1';
const SAVED_LANG = localStorage.getItem(LANG_KEY);
if (voiceLang && SAVED_LANG) voiceLang.value = SAVED_LANG;

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

const whisperEngine = new WhisperOfflineEngine({
  onStatus: (msg) => {
    statusEl.textContent = msg;
  },
  onProgress: (p) => {
    if (!whisperProgressWrap || !whisperProgressBar || !whisperProgressPct || !whisperProgressLabel) return;
    if (p.status === 'progress' && typeof p.progress === 'number') {
      const pct = Math.min(100, Math.round(p.progress));
      whisperProgressWrap.classList.remove('hidden');
      whisperProgressBar.style.width = `${pct}%`;
      whisperProgressPct.textContent = `${enToBnDigits(pct)}%`;
      whisperProgressLabel.textContent = p.file ? `ডাউনলোড: ${p.file}` : 'মডেল ডাউনলোড হচ্ছে...';
    } else if (p.status === 'done') {
      whisperProgressBar.style.width = '100%';
      whisperProgressPct.textContent = '১০০%';
    }
  },
  onReady: (device) => {
    if (whisperProgressWrap) whisperProgressWrap.classList.add('hidden');
    statusEl.textContent = `Whisper Bangla প্রস্তুত (${device.toUpperCase()})।`;
  },
  onError: (err) => {
    if (whisperProgressWrap) whisperProgressWrap.classList.add('hidden');
    statusEl.textContent = `Whisper ত্রুটি: ${err.message}`;
  }
});

let mediaRecorder = null;
let mediaStream = null;
let audioChunks = [];
let isWhisperRecording = false;

function stopWhisperTracks() {
  if (mediaStream) {
    mediaStream.getTracks().forEach(t => t.stop());
    mediaStream = null;
  }
}

async function startWhisperRecording() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    statusEl.textContent = 'এই ব্রাউজারে মাইক্রোফোন রেকর্ডিং সাপোর্ট করে না।';
    return;
  }
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioChunks = [];
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm';
    mediaRecorder = new MediaRecorder(mediaStream, mimeType ? { mimeType } : undefined);

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) audioChunks.push(e.data);
    };

    mediaRecorder.onstop = async () => {
      stopWhisperTracks();
      isWhisperRecording = false;
      updateMicUI(false);

      if (audioChunks.length === 0) return;
      const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType || 'audio/webm' });
      statusEl.textContent = 'Whisper দিয়ে ট্রান্সক্রাইব হচ্ছে...';

      try {
        const { text, elapsedMs, device } = await whisperEngine.transcribe(blob);
        if (text) {
          voiceInput.value = voiceInput.value.trim()
            ? `${voiceInput.value.trim()}, ${text}`
            : text;
          runCalculation();
          statusEl.textContent = `সম্পন্ন (${device.toUpperCase()}, ${enToBnDigits((elapsedMs / 1000).toFixed(1))} সে.)।`;
        } else {
          statusEl.textContent = 'কোনো স্পষ্ট কথা শনাক্ত হয়নি।';
        }
      } catch (err) {
        statusEl.textContent = `ট্রান্সক্রিপশন ত্রুটি: ${err.message}`;
      }
    };

    mediaRecorder.start();
    isWhisperRecording = true;
    updateMicUI(true);
    statusEl.textContent = 'রেকর্ডিং চলছে (Whisper Offline)... শেষ হলে "থামুন" বাটনে ট্যাপ করুন।';
  } catch (err) {
    stopWhisperTracks();
    isWhisperRecording = false;
    updateMicUI(false);
    statusEl.textContent = `মাইক্রোফোন ত্রুটি: ${err.message}`;
  }
}

function updateEngineUI() {
  const isWhisper = voiceEngine && voiceEngine.value === 'whisper';
  if (voiceLang) voiceLang.classList.toggle('hidden', isWhisper);
  if (isWhisper) {
    whisperEngine.preload();
  }
}

if (voiceEngine) {
  voiceEngine.addEventListener('change', () => {
    localStorage.setItem(ENGINE_KEY, voiceEngine.value);
    if (isListening && recognition) {
      manualStop = true;
      recognition.stop();
    }
    if (isWhisperRecording && mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
    }
    updateEngineUI();
  });
}

const DOMAIN_HINTS = [
  'মূল্য', 'দাম', 'স্ট্যাম্প', 'রেজিফিস', 'রেজিস্ট্রি',
  'উৎসকর', 'উৎস কর', 'খরচ', 'পার্সেন্ট', 'শতাংশ',
  'লাখ', 'লক্ষ', 'হাজার', 'কোটি', 'টাকা', 'বাদ', 'যোগ'
];

function pickBestAlternative(result) {
  let best = result[0].transcript;
  let bestScore = -1;
  for (let i = 0; i < result.length; i++) {
    const text = result[i].transcript || '';
    const confidence = result[i].confidence || 0;
    let score = confidence;
    if (/[0-9০-৯]/.test(text)) score += 0.35;
    for (const hint of DOMAIN_HINTS) {
      if (text.includes(hint)) score += 0.25;
    }
    if (score > bestScore) {
      bestScore = score;
      best = text;
    }
  }
  return best.trim();
}

let recognition = null;
let isListening = false;
let manualStop = true;
let sessionBaseText = '';
let sessionFinalText = '';

function updateMicUI(listening) {
  isListening = listening;
  micBtn.classList.toggle('listening', listening);
  if (micLabel) micLabel.textContent = listening ? 'থামুন' : 'বলুন';
  if (!listening && interimPreview) {
    interimPreview.classList.add('hidden');
    interimPreview.textContent = '';
  }
}

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;
  recognition.lang = voiceLang ? voiceLang.value : 'bn-IN';

  recognition.onstart = () => {
    updateMicUI(true);
    statusEl.textContent = 'শুনছি... লম্বা বাক্য বলুন, শেষ হলে "থামুন" বাটনে ট্যাপ করুন।';
  };

  recognition.onend = () => {
    // Auto-restart on brief silence timeouts until the user manually stops
    if (!manualStop) {
      sessionBaseText = voiceInput.value.trim();
      sessionFinalText = '';
      try {
        recognition.start();
        return;
      } catch {
        // fall through to stop UI
      }
    }
    updateMicUI(false);
    if (voiceInput.value.trim()) runCalculation();
  };

  recognition.onerror = (e) => {
    if (e.error === 'no-speech' && !manualStop) {
      return;
    }
    statusEl.textContent = `মাইক্রোফোন ত্রুটি: ${e.error}`;
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      manualStop = true;
      updateMicUI(false);
    }
  };

  recognition.onresult = (event) => {
    let interimText = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      if (res.isFinal) {
        const best = pickBestAlternative(res);
        if (best) {
          sessionFinalText = sessionFinalText ? `${sessionFinalText}, ${best}` : best;
        }
      } else {
        interimText += res[0].transcript;
      }
    }

    const combined = [sessionBaseText, sessionFinalText].filter(Boolean).join(', ');
    if (combined) {
      voiceInput.value = combined;
      runCalculation();
    }

    if (interimPreview) {
      if (interimText.trim()) {
        interimPreview.textContent = `শুনছি: ${interimText.trim()}`;
        interimPreview.classList.remove('hidden');
      } else {
        interimPreview.classList.add('hidden');
      }
    }
  };
}

if (voiceLang) {
  voiceLang.addEventListener('change', () => {
    localStorage.setItem(LANG_KEY, voiceLang.value);
    if (recognition) {
      recognition.lang = voiceLang.value;
      if (isListening) {
        manualStop = true;
        recognition.stop();
        setTimeout(() => {
          manualStop = false;
          sessionBaseText = voiceInput.value.trim();
          sessionFinalText = '';
          recognition.start();
        }, 250);
      }
    }
  });
}

micBtn.addEventListener('click', () => {
  const activeEngine = voiceEngine ? voiceEngine.value : 'webspeech';

  if (activeEngine === 'whisper') {
    if (isWhisperRecording && mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
      statusEl.textContent = 'রেকর্ডিং শেষ, প্রসেস হচ্ছে...';
      return;
    }
    startWhisperRecording();
    return;
  }

  if (!recognition) {
    statusEl.textContent = 'এই ব্রাউজারে Web Speech API সাপোর্ট করে না। Whisper Offline অথবা Chrome ব্যবহার করুন।';
    return;
  }
  if (isListening) {
    manualStop = true;
    recognition.stop();
    statusEl.textContent = 'ভয়েস ইনপুট থামানো হয়েছে।';
    return;
  }
  manualStop = false;
  sessionBaseText = voiceInput.value.trim();
  sessionFinalText = '';
  recognition.lang = voiceLang ? voiceLang.value : 'bn-IN';
  try {
    recognition.start();
  } catch (err) {
    statusEl.textContent = `মাইক্রোফোন চালু করা যায়নি: ${err.message}`;
  }
});

updateEngineUI();

function setInputMode(mode) {
  const isManual = mode !== 'voice';
  if (modeManualBtn) {
    modeManualBtn.classList.toggle('active', isManual);
    modeManualBtn.setAttribute('aria-selected', String(isManual));
  }
  if (modeVoiceBtn) {
    modeVoiceBtn.classList.toggle('active', !isManual);
    modeVoiceBtn.setAttribute('aria-selected', String(!isManual));
  }
  if (manualCard) manualCard.classList.toggle('hidden', !isManual);
  if (voiceCard) voiceCard.classList.toggle('hidden', isManual);
  if (isManual && isListening && recognition) {
    manualStop = true;
    recognition.stop();
  }
}

if (modeManualBtn) modeManualBtn.addEventListener('click', () => setInputMode('manual'));
if (modeVoiceBtn) modeVoiceBtn.addEventListener('click', () => setInputMode('voice'));

async function renderHistory() {
  if (!historyListEl) return;
  try {
    const items = await loadHistory();
    historyListEl.innerHTML = '';
    if (!items.length) {
      historyListEl.innerHTML = '<p class="history-empty">এখনো কোনো হিসাব সংরক্ষিত নেই।</p>';
      return;
    }
    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'history-item';

      const meta = document.createElement('div');
      meta.className = 'history-meta';

      const title = document.createElement('span');
      title.className = 'history-title';
      title.textContent = item.profile_name || 'হিসাব';

      const time = document.createElement('span');
      time.className = 'history-time';
      const dateStr = new Date(item.timestamp).toLocaleString('bn-BD', {
        hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short'
      });
      time.textContent = `${item.mode === 'voice' ? 'ভয়েস' : 'ম্যানুয়াল'} • ${dateStr}`;

      meta.appendChild(title);
      meta.appendChild(time);

      const total = document.createElement('span');
      total.className = 'history-total';
      total.textContent = `${formatMoney(item.result?.total || 0, true)} ৳`;

      btn.appendChild(meta);
      btn.appendChild(total);

      btn.addEventListener('click', () => {
        if (item.profile_id && profiles.some(p => p.id === item.profile_id)) {
          profileSelect.value = item.profile_id;
          renderRulePreview();
        }
        manualValues = { ...(item.inputs || {}) };
        const active = profiles.find(p => p.id === profileSelect.value) || profiles[0];
        renderManualInputs(active);
        if (item.voice_text && voiceInput) voiceInput.value = item.voice_text;
        if (item.result) renderResult(item.result);
        resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });

      historyListEl.appendChild(btn);
    }
  } catch {
    // ignore IndexedDB errors
  }
}

async function persistHistory(mode, profile, inputs, result, voiceText = '') {
  try {
    await saveHistory({
      timestamp: Date.now(),
      mode,
      profile_id: profile.id,
      profile_name: profile.profile_name,
      inputs: { ...inputs },
      voice_text: voiceText,
      result
    });
    await renderHistory();
  } catch {
    // ignore IndexedDB errors
  }
}

if (manualCalcBtn) {
  manualCalcBtn.addEventListener('click', async () => {
    const profile = profiles.find(p => p.id === profileSelect.value) || profiles[0];
    if (Object.keys(manualValues).length === 0) {
      statusEl.textContent = 'অনুগ্রহ করে অন্তত একটি সংখ্যা লিখুন।';
      return;
    }
    const parsed = { variables: { ...manualValues }, free_items: [], warnings: [] };
    const result = calculateWithProfile(parsed, profile);
    renderResult(result);
    await persistHistory('manual', profile, manualValues, result);
  });
}

if (manualClearBtn) {
  manualClearBtn.addEventListener('click', () => {
    manualValues = {};
    const active = profiles.find(p => p.id === profileSelect.value) || profiles[0];
    renderManualInputs(active);
    resultSection.classList.add('hidden');
    statusEl.textContent = '';
  });
}

if (clearHistoryBtn) {
  clearHistoryBtn.addEventListener('click', async () => {
    await clearHistory();
    await renderHistory();
  });
}

calcBtn.addEventListener('click', async () => {
  const text = voiceInput.value.trim();
  const profile = profiles.find(p => p.id === profileSelect.value) || profiles[0];
  if (!text) {
    statusEl.textContent = 'অনুগ্রহ করে কিছু বলুন বা লিখুন।';
    return;
  }
  const parsed = parseVoiceInput(text, profile.variables || []);
  manualValues = { ...parsed.variables };
  renderManualInputs(profile);
  const result = calculateWithProfile(parsed, profile);
  const warningText = parsed.warnings && parsed.warnings.length > 0 ? parsed.warnings[0].reason : '';
  renderResult(result, warningText);
  await persistHistory('voice', profile, manualValues, result, text);
});
clearBtn.addEventListener('click', () => {
  voiceInput.value = '';
  manualValues = {};
  const active = profiles.find(p => p.id === profileSelect.value) || profiles[0];
  renderManualInputs(active);
  resultSection.classList.add('hidden');
  statusEl.textContent = '';
});

copyBtn.addEventListener('click', async () => {
  if (!lastResult) return;
  await navigator.clipboard.writeText(formatMemoText(lastResult, true));
  statusEl.textContent = 'মেমো ক্লিপবোর্ডে কপি হয়েছে!';
});

if (memoImgBtn) {
  memoImgBtn.addEventListener('click', async () => {
    if (!lastResult) return;
    try {
      await downloadMemoImage(lastResult);
      statusEl.textContent = 'মেমো ইমেজ (PNG) ডাউনলোড হয়েছে!';
    } catch (err) {
      statusEl.textContent = `ইমেজ ত্রুটি: ${err.message}`;
    }
  });
}

if (memoPdfBtn) {
  memoPdfBtn.addEventListener('click', () => {
    if (!lastResult) return;
    try {
      printMemoPdf(lastResult);
      statusEl.textContent = 'PDF সেভ/প্রিন্ট উইন্ডো খোলা হয়েছে।';
    } catch (err) {
      statusEl.textContent = `PDF ত্রুটি: ${err.message}`;
    }
  });
}

whatsappBtn.addEventListener('click', () => {
  if (!lastResult) return;
  const text = encodeURIComponent(formatMemoText(lastResult, true));
  window.open(`https://wa.me/?text=${text}`, '_blank');
});

toggleProfileBtn.addEventListener('click', () => profileBuilder.classList.toggle('hidden'));
cancelProfileBtn.addEventListener('click', () => profileBuilder.classList.add('hidden'));
saveProfileBtn.addEventListener('click', () => {
  const name = newProfileName.value.trim();
  const pct = parseFloat(newProfilePercent.value);
  if (!name || Number.isNaN(pct)) {
    statusEl.textContent = 'সঠিক নাম ও শতকরা হার দিন।';
    return;
  }
  const newProfile = {
    id: `custom_${Date.now()}`,
    profile_name: name,
    variables: ['মূল্য', 'স্ট্যাম্প', 'রেজিফিস', 'উৎসকর', 'খরচ'],
    rules: [
      { item: `মূল্য এর ${pct}%`, formula: `মূল্য * ${pct / 100}`, operation: 'ADD' },
      { item: 'স্ট্যাম্প বাদ', formula: 'স্ট্যাম্প', operation: 'SUB' },
      { item: 'রেজিফিস', formula: 'রেজিফিস', operation: 'ADD' },
      { item: 'উৎসকর', formula: 'উৎসকর', operation: 'ADD' },
      { item: 'খরচ', formula: 'খরচ', operation: 'ADD' }
    ]
  };
  profiles.push(newProfile);
  saveProfiles(profiles);
  renderProfileOptions(newProfile.id);
  newProfileName.value = '';
  newProfilePercent.value = '';
  profileBuilder.classList.add('hidden');
  statusEl.textContent = `"${name}" প্রোফাইল সেভ হয়েছে।`;
  if (voiceInput.value.trim()) runCalculation();
});

const analysisController = initAnalysisController();

function setMainView(view) {
  const isCalc = view === 'calculator';
  const isDash = view === 'dashboard';
  const isAna = view === 'analysis';
  if (viewCalcBtn) {
    viewCalcBtn.classList.toggle('active', isCalc);
    viewCalcBtn.setAttribute('aria-selected', String(isCalc));
  }
  if (viewDashBtn) {
    viewDashBtn.classList.toggle('active', isDash);
    viewDashBtn.setAttribute('aria-selected', String(isDash));
  }
  if (viewAnalysisBtn) {
    viewAnalysisBtn.classList.toggle('active', isAna);
    viewAnalysisBtn.setAttribute('aria-selected', String(isAna));
  }
  if (calculatorView) calculatorView.classList.toggle('hidden', !isCalc);
  if (dashboardView) dashboardView.classList.toggle('hidden', !isDash);
  if (analysisView) analysisView.classList.toggle('hidden', !isAna);
  if (isAna) analysisController.refreshAnalysis();
}

if (viewCalcBtn) viewCalcBtn.addEventListener('click', () => setMainView('calculator'));
if (viewDashBtn) viewDashBtn.addEventListener('click', () => setMainView('dashboard'));
if (viewAnalysisBtn) viewAnalysisBtn.addEventListener('click', () => setMainView('analysis'));

renderProfileOptions(profiles[0].id);
setMainView('calculator');
setInputMode('manual');
renderHistory();

initClientController({
  getActiveProfile: () => profiles.find(p => p.id === profileSelect.value) || profiles[0],
  getCurrentManualValues: () => ({ ...manualValues }),
  getCurrentRawTotal: () => lastResult?.total_base || 0,
  setStatus: (msg) => {
    if (statusEl) statusEl.textContent = msg;
  }
});
