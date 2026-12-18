import { bnTextToNumber, normalizeBanglaSTT } from './normalizer.js';

export const KEYWORDS = {
  "মূল্য": ["মূল্য", "মুল্য", "দাম"],
  "স্ট্যাম্প": ["স্ট্যাম্প", "স্টাম", "স্টেম্প", "ইস্টাম্প"],
  "রেজিফিস": ["রেজিফিস", "রেজি ফিস", "রেজিস্ট্রি ফিস", "রেজিস্ট্রি ফি", "রেজি ফি", "রেজিস্ট্রি"],
  "উৎসকর": ["উৎসকর", "উৎস কর", "উৎসকোর", "ট্যাক্স"],
  "জমির_পরিমাণ": ["জমির পরিমাণ", "জমির সাইজ", "শতক", "শতাংশ জমি", "ল্যান্ড সাইজ"],
  "স্কয়ার_ফিট": ["স্কয়ার ফিট", "বর্গফুট", "স্কয়ার ফিট", "এসএফটি"],
  "শতাংশ_দাম": ["প্রতি শতাংশের দাম", "শতাংশ দাম", "শতক দাম", "ডিএসএম দাম"],
  "খরচ": ["খরচ", "খরজ", "অন্যান্য"],
  "শতকরা": ["পার্সেন্ট", "পারসেন্ট", "পার্সেন", "শতাংশ", "%"]
};

const ALL_ALIASES = Object.values(KEYWORDS)
  .flat()
  .sort((a, b) => b.length - a.length);

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function splitByKeywordBoundaries(text) {
  const aliasPattern = ALL_ALIASES.map(escapeRegex).join('|');
  const boundaryRegex = new RegExp(`(?<!^)(?=(?:${aliasPattern}))`, 'g');
  return text
    .split(boundaryRegex)
    .map(part => part.trim())
    .filter(Boolean);
}

export function detectSuspiciousNumber(chunk, num) {
  const digitsOnly = chunk.replace(/[^0-9]/g, '');
  const hasMultiplier = /(লাখ|লক্ষ|হাজার|কোটি)/.test(chunk);
  if (!hasMultiplier && digitsOnly.length >= 6) {
    return {
      raw: digitsOnly,
      value: num,
      chunk,
      reason: 'একসাথে অনেকগুলো সংখ্যা চলে এসেছে (যেমন: ২০০৩৮৮২৬৪) — দয়া করে যাচাই করুন।'
    };
  }
  return null;
}

export function parseVoiceInput(sentence, expectedOrder = []) {
  const normalized = normalizeBanglaSTT(sentence);
  const rawChunks = normalized
    .split(/[,।]| এবং | আর /)
    .map(c => c.trim())
    .filter(Boolean);

  // Also split chunks that have multiple keywords with no commas between them
  const chunks = rawChunks.flatMap(chunk => splitByKeywordBoundaries(chunk));

  const extracted = {
    variables: {},
    free_items: [],
    warnings: []
  };

  for (const chunk of chunks) {
    const num = bnTextToNumber(chunk);
    if (num === null) continue;

    const warning = detectSuspiciousNumber(chunk, num);
    if (warning) {
      extracted.warnings.push(warning);
    }

    const isSub = ["বাদ", "বিয়োগ", "বিয়োগ", "কম", "মাইনাস"].some(w => chunk.includes(w));
    const op = isSub ? "SUB" : "ADD";
    const isPercent = KEYWORDS["শতকরা"].some(w => chunk.includes(w));

    let matchedVar = null;
    for (const [varName, aliases] of Object.entries(KEYWORDS)) {
      if (varName === "শতকরা") continue;
      if (aliases.some(alias => chunk.includes(alias))) {
        matchedVar = varName;
        break;
      }
    }

    if (matchedVar) {
      extracted.variables[matchedVar] = num;
    } else if (isPercent) {
      extracted.variables["শতকরা"] = num;
    } else {
      extracted.free_items.push({ label: chunk, value: num, op });
    }
  }

  // Positional fallback when STT drops a variable name (e.g. "লভ ২০ লাখ ৫০ হাজার")
  if (expectedOrder.length > 0 && extracted.free_items.length > 0) {
    const remainingFree = [];
    for (const item of extracted.free_items) {
      const nextMissing = expectedOrder.find(
        varName => !Object.prototype.hasOwnProperty.call(extracted.variables, varName)
      );
      if (nextMissing) {
        extracted.variables[nextMissing] = item.value;
      } else {
        remainingFree.push(item);
      }
    }
    extracted.free_items = remainingFree;
  }

  return extracted;
}
