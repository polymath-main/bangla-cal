import { BN_DIGITS, EN_TO_BN_DIGITS, UNIT_MAP, MULTIPLIERS } from './data.js';

export function bnToEnDigits(str) {
  return String(str).replace(/[০-৯]/g, ch => BN_DIGITS[ch] ?? ch);
}

export function enToBnDigits(str) {
  return String(str).replace(/[0-9]/g, ch => EN_TO_BN_DIGITS[ch] ?? ch);
}

const STT_CORRECTIONS = [
  [/সাড়ে|সারে|সারি|শারে/g, 'সাড়ে'],
  [/আড়াই|আরাই/g, 'আড়াই'],
  [/দেড়|দের/g, 'দেড়'],
  [/লাক|লাক্ষ|লখ/g, 'লাখ'],
  [/হাজর|হজার/g, 'হাজার'],
  [/কুটি|কোটিই/g, 'কোটি'],
  [/স্টাম|স্টেম্প|ইস্টাম্প|ইস্টাম/g, 'স্ট্যাম্প'],
  [/রেজি\s*ফিস|রেজিস্ট্রি\s*ফিস|রেজিস্ট্রি\s*ফি|রেজি\s*ফি|রেজিফী/g, 'রেজিফিস'],
  [/উৎস\s*কর|উৎসকোর|উটসকর|উটস\s*কর/g, 'উৎসকর'],
  [/পার্সেন্টেজ|পার্সেন|পারসেন্ট|শতাংশ/g, 'পার্সেন্ট'],
  [/মূল্যে|মুল্য|মুল্যে/g, 'মূল্য'],
  [/খরজ|খরচটা/g, 'খরচ']
];

export function normalizeBanglaSTT(text) {
  let out = bnToEnDigits(text).replace(/[।]/g, ',').trim();
  // Separate joined digits and multiplier words (e.g., "5লাখ" -> "5 লাখ")
  out = out.replace(/(\d+(?:\.\d+)?)\s*(লাখ|লক্ষ|হাজার|কোটি|শো|শ)/g, '$1 $2');
  for (const [pattern, replacement] of STT_CORRECTIONS) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/\s+/g, ' ').trim();
}

export function bnTextToNumber(text) {
  const cleaned = normalizeBanglaSTT(text);

  const directMatch = cleaned.match(/\d+(\.\d+)?/);
  const hasMultiplier = Object.keys(MULTIPLIERS).some(k => cleaned.includes(k));
  if (directMatch && !hasMultiplier) {
    return parseFloat(directMatch[0]);
  }

  const tokens = cleaned.split(/\s+/);
  let total = 0;
  let current = 0;
  let isSare = false;
  let foundAny = false;

  for (const token of tokens) {
    if (token === 'সাড়ে' || token === 'সাড়ে') {
      isSare = true;
      continue;
    }

    if (/^\d+(\.\d+)?$/.test(token)) {
      const val = parseFloat(token);
      current += isSare ? val + 0.5 : val;
      isSare = false;
      foundAny = true;
    } else if (Object.prototype.hasOwnProperty.call(UNIT_MAP, token)) {
      const val = UNIT_MAP[token];
      current += isSare ? val + 0.5 : val;
      isSare = false;
      foundAny = true;
    } else if (Object.prototype.hasOwnProperty.call(MULTIPLIERS, token)) {
      const mult = MULTIPLIERS[token];
      if (current === 0) current = 1;
      total += current * mult;
      current = 0;
      foundAny = true;
    }
  }

  total += current;
  return foundAny ? total : null;
}
