import { bnTextToNumber } from './normalizer.js';

export const KEYWORDS = {
  "মূল্য": ["মূল্য", "দাম"],
  "স্ট্যাম্প": ["স্ট্যাম্প", "স্টাম"],
  "রেজিফিস": ["রেজিফিস", "রেজিস্ট্রি ফিস", "রেজিস্ট্রি ফি", "রেজিস্ট্রি"],
  "উৎসকর": ["উৎসকর", "উৎস কর", "ট্যাক্স"],
  "খরচ": ["খরচ", "অন্যান্য"],
  "শতকরা": ["পার্সেন্ট", "শতাংশ", "%"]
};

export function parseVoiceInput(sentence) {
  const chunks = sentence
    .split(/[,।]| এবং | আর /)
    .map(c => c.trim())
    .filter(Boolean);

  const extracted = { variables: {}, free_items: [] };

  for (const chunk of chunks) {
    const num = bnTextToNumber(chunk);
    if (num === null) continue;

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

  return extracted;
}
