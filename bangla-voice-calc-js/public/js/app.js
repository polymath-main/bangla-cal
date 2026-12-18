import { DEFAULT_PROFILES } from './data.js';
import { parseVoiceInput } from './parser.js';
import { calculateWithProfile } from './engine.js';
import { formatMoney, formatMemoText } from './formatter.js';

const STORAGE_KEY = 'bangla_voice_calc_profiles_v1';

function loadProfiles() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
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
const voiceInput = document.getElementById('voiceInput');
const voiceLang = document.getElementById('voiceLang');
const micBtn = document.getElementById('micBtn');
const micLabel = document.getElementById('micLabel');
const interimPreview = document.getElementById('interimPreview');
const calcBtn = document.getElementById('calcBtn');
const clearBtn = document.getElementById('clearBtn');
const statusEl = document.getElementById('status');
const resultSection = document.getElementById('resultSection');
const resultProfileName = document.getElementById('resultProfileName');
const totalAmount = document.getElementById('totalAmount');
const breakdownList = document.getElementById('breakdownList');
const copyBtn = document.getElementById('copyBtn');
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

function renderProfileOptions(selectedId) {
  profileSelect.innerHTML = '';
  for (const p of profiles) {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.profile_name;
    if (p.id === selectedId) opt.selected = true;
    profileSelect.appendChild(opt);
  }
  renderRulePreview();
}

function runCalculation() {
  const text = voiceInput.value.trim();
  if (!text) {
    statusEl.textContent = 'অনুগ্রহ করে কিছু বলুন বা লিখুন।';
    return;
  }
  const profile = profiles.find(p => p.id === profileSelect.value) || profiles[0];
  const parsed = parseVoiceInput(text);
  const result = calculateWithProfile(parsed, profile);
  lastResult = result;

  resultProfileName.textContent = result.profile_name;
  totalAmount.textContent = formatMoney(result.total, true);
  breakdownList.innerHTML = '';

  for (const row of result.breakdown) {
    const div = document.createElement('div');
    div.className = `breakdown-row ${row.sign === '-' ? 'sub' : 'add'}`;
    div.innerHTML = `<span>${row.sign === '-' ? '−' : '+'} ${row.item}</span><strong>${formatMoney(row.amount, true)} ৳</strong>`;
    breakdownList.appendChild(div);
  }

  resultSection.classList.remove('hidden');
  statusEl.textContent = 'হিসাব সম্পন্ন হয়েছে।';
}

profileSelect.addEventListener('change', () => {
  renderRulePreview();
  if (voiceInput.value.trim()) runCalculation();
});

document.querySelectorAll('.chip[data-sample]').forEach(chip => {
  chip.addEventListener('click', () => {
    voiceInput.value = chip.getAttribute('data-sample') || '';
    runCalculation();
  });
});

// Voice Recognition (Web Speech API) — continuous mode for long inputs
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const LANG_KEY = 'bangla_voice_calc_lang_v1';
const SAVED_LANG = localStorage.getItem(LANG_KEY);
if (voiceLang && SAVED_LANG) voiceLang.value = SAVED_LANG;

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
  if (!recognition) {
    statusEl.textContent = 'এই ব্রাউজারে Web Speech API সাপোর্ট করে না। দয়া করে Chrome ব্যবহার করুন।';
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

calcBtn.addEventListener('click', runCalculation);
clearBtn.addEventListener('click', () => {
  voiceInput.value = '';
  resultSection.classList.add('hidden');
  statusEl.textContent = '';
});

copyBtn.addEventListener('click', async () => {
  if (!lastResult) return;
  await navigator.clipboard.writeText(formatMemoText(lastResult, true));
  statusEl.textContent = 'মেমো ক্লিপবোর্ডে কপি হয়েছে!';
});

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

renderProfileOptions(profiles[0].id);
voiceInput.value = 'মূল্য পাঁচ লাখ, স্ট্যাম্প একশো, রেজিফিস তিনশ আটাশি, উৎসকর পঞ্চাশ হাজার টাকা, খরচ ছয়শ টাকা';
runCalculation();
