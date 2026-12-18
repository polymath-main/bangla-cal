import { BN_DIGITS, EN_TO_BN_DIGITS, UNIT_MAP, MULTIPLIERS } from './data.js';

export function bnToEnDigits(str) {
  return String(str).replace(/[০-৯]/g, ch => BN_DIGITS[ch] ?? ch);
}

export function enToBnDigits(str) {
  return String(str).replace(/[0-9]/g, ch => EN_TO_BN_DIGITS[ch] ?? ch);
}

export function bnTextToNumber(text) {
  const cleaned = bnToEnDigits(text).trim();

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
