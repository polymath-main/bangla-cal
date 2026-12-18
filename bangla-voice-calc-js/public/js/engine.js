import { calculateTTM } from './ttm-engine.js';

export function safeEval(expr) {
  if (!/^[0-9+\-*/().\s]+$/.test(expr)) {
    throw new Error(`Invalid expression: ${expr}`);
  }
  return Function(`"use strict"; return (${expr});`)();
}

export function calculateWithProfile(parsedData, profile) {
  const varsMap = parsedData.variables || {};

  if (profile.engine === 'ttm' && profile.ttm_deed_type) {
    return calculateTTM(profile.ttm_deed_type, varsMap, profile.profile_name);
  }

  const breakdown = [];
  let total = 0;

  for (const rule of profile.rules) {
    let expr = rule.formula;
    let missingVar = false;

    for (const varName of profile.variables) {
      if (expr.includes(varName)) {
        if (Object.prototype.hasOwnProperty.call(varsMap, varName)) {
          expr = expr.replaceAll(varName, String(varsMap[varName]));
        } else {
          missingVar = true;
        }
      }
    }

    if (missingVar) continue;

    const value = Number(safeEval(expr));
    if (Number.isNaN(value)) continue;

    const sign = rule.operation === "SUB" ? "-" : "+";
    total += rule.operation === "SUB" ? -value : value;

    breakdown.push({
      item: rule.item,
      formula: rule.formula,
      amount: Math.round(value * 100) / 100,
      sign
    });
  }

  for (const freeItem of parsedData.free_items || []) {
    const sign = freeItem.op === "SUB" ? "-" : "+";
    total += freeItem.op === "SUB" ? -freeItem.value : freeItem.value;
    breakdown.push({
      item: freeItem.label,
      formula: String(freeItem.value),
      amount: Math.round(freeItem.value * 100) / 100,
      sign
    });
  }

  return {
    profile_name: profile.profile_name,
    breakdown,
    total: Math.round(total * 100) / 100
  };
}
