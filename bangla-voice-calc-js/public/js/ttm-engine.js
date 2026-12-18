import { formatMoney } from './formatter.js';

export function toInt(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new Error('Invalid number input');
  }
  return Math.trunc(value);
}

export function percent(base, rate) {
  return Math.trunc((base * rate) / 100);
}

export function bankFee(amount) {
  const amt = toInt(amount);
  return amt <= 100000 ? 58 : 115;
}

export function withBankFee(base) {
  const cleanBase = toInt(base);
  const fee = bankFee(cleanBase);
  return { base: cleanBase, bank_fee: fee, total: cleanBase + fee };
}

export function calcStamp(deedAmount, stampAttached = 0) {
  const raw = percent(deedAmount, 1.5);
  const result = raw - toInt(stampAttached);
  return result < 0 ? 0 : result;
}

export function calcRegFee(deedAmount) {
  return percent(deedAmount, 1) + 388;
}

export function calcIncomeTax(squareFeet, rate) {
  if (typeof squareFeet !== 'number' || squareFeet <= 0) return 0;
  return Math.ceil((squareFeet / 10.76) * rate);
}

export function multiply(a, b) {
  return toInt(a * b);
}

export const TTM_DISPLAY_NAMES = {
  STAMP: 'স্ট্যাম্প ডিউটি (১.৫% − স্ট্যাম্প)',
  REG_FEE: 'রেজিস্ট্রি ফি (১% + ৩৮৮)',
  TOWN_TAX: 'পৌর/টাউন ট্যাক্স',
  LOCAL_TAX: 'স্থানীয় কর (Local Tax)',
  LOCAL_TAX_1: 'স্থানীয় কর ১ (DSM)',
  INCOME_TAX_2: 'উৎস কর ২ (DSM)',
  INCOME_TAX: 'আয়কর (স্কয়ার ফিট)',
  VAT: 'ভ্যাট (VAT)'
};

const NO_BANK_FEE = new Set(['LOCAL_TAX', 'LOCAL_TAX_1', 'INCOME_TAX', 'VAT', 'INCOME_TAX_2']);

export const TTM_RULES = {
  SALE_VILLAGE: [
    { name: 'STAMP', type: 'STAMP' },
    { name: 'REG_FEE', type: 'REG_FEE' },
    { name: 'TOWN_TAX', type: 'PERCENT', rate: 3 },
    { name: 'LOCAL_TAX', type: 'PERCENT', rate: 2 }
  ],
  SALE_TOWN: [
    { name: 'STAMP', type: 'STAMP' },
    { name: 'REG_FEE', type: 'REG_FEE' },
    { name: 'TOWN_TAX', type: 'PERCENT', rate: 3 },
    { name: 'LOCAL_TAX', type: 'PERCENT', rate: 3 }
  ],
  SALE_TOWN_LAND: [
    { name: 'STAMP', type: 'STAMP' },
    { name: 'REG_FEE', type: 'REG_FEE' },
    { name: 'TOWN_TAX', type: 'PERCENT', rate: 3 },
    { name: 'LOCAL_TAX', type: 'LAND_FIXED' }
  ],
  SALE_TOWN_FLAT: [
    { name: 'STAMP', type: 'STAMP' },
    { name: 'REG_FEE', type: 'REG_FEE' },
    { name: 'TOWN_TAX', type: 'PERCENT', rate: 3 },
    { name: 'LOCAL_TAX_1', type: 'DSM_PERCENT', rate: 3 },
    { name: 'INCOME_TAX_2', type: 'DSM_PERCENT', rate: 3 },
    { name: 'INCOME_TAX', type: 'INCOME', rate: 300 },
    { name: 'VAT', type: 'PERCENT', rate: 2 }
  ],
  SALE_TOWN_SHOP: [
    { name: 'STAMP', type: 'STAMP' },
    { name: 'REG_FEE', type: 'REG_FEE' },
    { name: 'TOWN_TAX', type: 'PERCENT', rate: 3 },
    { name: 'LOCAL_TAX_1', type: 'DSM_PERCENT', rate: 3 },
    { name: 'INCOME_TAX_2', type: 'DSM_PERCENT', rate: 3 },
    { name: 'INCOME_TAX', type: 'INCOME', rate: 1000 },
    { name: 'VAT', type: 'PERCENT', rate: 2 }
  ],
  DEED_GIFT: [
    { name: 'STAMP', type: 'STAMP' },
    { name: 'REG_FEE', type: 'REG_FEE' },
    { name: 'TOWN_TAX', type: 'PERCENT', rate: 3 }
  ]
};

export function mapParsedToTTMInput(varsMap = {}) {
  return {
    deed_amount: Number(varsMap['মূল্য'] || 0),
    stamp_attached: Number(varsMap['স্ট্যাম্প'] || 0),
    land_size: Number(varsMap['জমির_পরিমাণ'] || 0),
    square_feet: Number(varsMap['স্কয়ার_ফিট'] || 0),
    per_dsm_price: Number(varsMap['শতাংশ_দাম'] || 0)
  };
}

function computeTTMBase(rule, input) {
  const deed = toInt(input.deed_amount || 0);
  switch (rule.type) {
    case 'STAMP':
      return calcStamp(deed, input.stamp_attached || 0);
    case 'REG_FEE':
      return calcRegFee(deed);
    case 'PERCENT':
      return percent(deed, rule.rate);
    case 'LAND_FIXED':
      return multiply(input.land_size || 0, 25000);
    case 'DSM_PERCENT':
      return percent(input.per_dsm_price || 0, rule.rate);
    case 'INCOME':
      return calcIncomeTax(input.square_feet || 0, rule.rate);
    default:
      throw new Error(`Unknown TTM rule type: ${rule.type}`);
  }
}

export function calculateTTM(deedType, varsMap, profileName) {
  const rules = TTM_RULES[deedType];
  if (!rules) {
    throw new Error(`Invalid TTM deed type: ${deedType}`);
  }

  const input = mapParsedToTTMInput(varsMap);
  const breakdown = [];
  let grandBase = 0;
  let grandBankFee = 0;
  let grandTotal = 0;

  for (const rule of rules) {
    const base = computeTTMBase(rule, input);
    const result = NO_BANK_FEE.has(rule.name)
      ? { base, bank_fee: 0, total: base }
      : withBankFee(base);

    const label = TTM_DISPLAY_NAMES[rule.name] || rule.name;

    breakdown.push({
      item: label,
      formula: rule.type,
      base: result.base,
      bank_fee: result.bank_fee,
      amount: result.total,
      sign: '+'
    });
    grandBase += result.base;
    grandBankFee += result.bank_fee;
    grandTotal += result.total;
  }

  return {
    profile_name: profileName || deedType,
    breakdown,
    total_base: grandBase,
    total_bank_fee: grandBankFee,
    total: grandTotal
  };
}
