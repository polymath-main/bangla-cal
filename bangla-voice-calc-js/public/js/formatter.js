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
    if (row.bank_fee && row.bank_fee > 0) {
      lines.push(
        `  ${row.sign} ${row.item}: মূল ${formatMoney(row.base, useBnDigits)} + ফি ${formatMoney(row.bank_fee, useBnDigits)} = ${formatMoney(row.amount, useBnDigits)} টাকা`
      );
    } else {
      lines.push(`  ${row.sign} ${row.item}: ${formatMoney(row.amount, useBnDigits)} টাকা`);
    }
  }
  lines.push("--------------------------------------");
  if (typeof result.total_base === 'number' && result.total_bank_fee > 0) {
    lines.push(`  মূল মোট (ফি ছাড়া): ${formatMoney(result.total_base, useBnDigits)} টাকা`);
    lines.push(`  মোট ব্যাংক ফি: ${formatMoney(result.total_bank_fee, useBnDigits)} টাকা`);
  }
  lines.push(`  সর্বমোট (ফি সহ): ${formatMoney(result.total, useBnDigits)} টাকা`);
  return lines.join("\n");
}
