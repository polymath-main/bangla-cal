import { enToBnDigits } from './normalizer.js';

export function formatMoney(amount, useBnDigits = false) {
  const formatted = Number(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return useBnDigits ? enToBnDigits(formatted) : formatted;
}

export function formatMemoText(result, useBnDigits = true) {
  const lines = [`=== প্রোফাইল: ${result.profile_name} ===`];
  for (const row of result.breakdown) {
    lines.push(`  ${row.sign} ${row.item}: ${formatMoney(row.amount, useBnDigits)} টাকা`);
  }
  lines.push("--------------------------------------");
  lines.push(`  সর্বমোট: ${formatMoney(result.total, useBnDigits)} টাকা`);
  return lines.join("\n");
}
