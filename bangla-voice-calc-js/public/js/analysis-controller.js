import {
  listClients,
  listAllDeedsWithCalculations,
  listAllExpenses,
  getLocalDateString
} from './models/index.js';
import { enToBnDigits } from './normalizer.js';
import { formatMoney } from './formatter.js';

function getItemDate(item) {
  if (item?.date) return item.date;
  return getLocalDateString(item?.createdAt || Date.now());
}

export function initAnalysisController() {
  const kpiDeedsEl = document.getElementById('anaTotalDeeds');
  const kpiClientsEl = document.getElementById('anaTotalClients');
  const kpiRawEl = document.getElementById('anaTotalRaw');
  const kpiKhorochEl = document.getElementById('anaTotalKhoroch');
  const kpiManualEl = document.getElementById('anaTotalManual');
  const kpiGrandEl = document.getElementById('anaGrandTotal');
  const kpiAvgDeedEl = document.getElementById('anaAvgDeed');
  const kpiAvgDayEl = document.getElementById('anaAvgDay');
  const byTypeEl = document.getElementById('anaByTypeList');
  const byClientEl = document.getElementById('anaByClientList');
  const byDateEl = document.getElementById('anaByDateList');

  async function refreshAnalysis() {
    const [clients, deeds, expenses] = await Promise.all([
      listClients(),
      listAllDeedsWithCalculations(),
      listAllExpenses()
    ]);

    const clientNameMap = new Map(clients.map((c) => [c.clientId, c.name]));

    let totalRaw = 0;
    let totalKhoroch = 0;
    let totalManual = 0;

    const byType = new Map();
    const byClient = new Map();
    const byDate = new Map();

    const ensureDate = (dateStr) => {
      if (!byDate.has(dateStr)) {
        byDate.set(dateStr, { date: dateStr, deeds: 0, raw: 0, khoroch: 0, manual: 0, total: 0 });
      }
      return byDate.get(dateStr);
    };

    const ensureClient = (clientId) => {
      if (!byClient.has(clientId)) {
        byClient.set(clientId, {
          clientId,
          name: clientNameMap.get(clientId) || 'অজানা ক্লায়েন্ট',
          deeds: 0,
          raw: 0,
          khoroch: 0,
          manual: 0,
          total: 0
        });
      }
      return byClient.get(clientId);
    };

    for (const { deed, calculation } of deeds) {
      const raw = Number(calculation.rawTotal || 0);
      const khoroch = Number(calculation.extraExpense || 0);
      const sum = raw + khoroch;

      totalRaw += raw;
      totalKhoroch += khoroch;

      const typeKey = deed.title || deed.deedType || 'অন্যান্য';
      if (!byType.has(typeKey)) {
        byType.set(typeKey, { label: typeKey, count: 0, total: 0 });
      }
      const t = byType.get(typeKey);
      t.count += 1;
      t.total += sum;

      const c = ensureClient(deed.clientId);
      c.deeds += 1;
      c.raw += raw;
      c.khoroch += khoroch;
      c.total += sum;

      const d = ensureDate(getItemDate(deed));
      d.deeds += 1;
      d.raw += raw;
      d.khoroch += khoroch;
      d.total += sum;
    }

    for (const exp of expenses) {
      const amt = Number(exp.amount || 0);
      totalManual += amt;

      const c = ensureClient(exp.clientId);
      c.manual += amt;
      c.total += amt;

      const d = ensureDate(getItemDate(exp));
      d.manual += amt;
      d.total += amt;
    }

    const grandTotal = totalRaw + totalKhoroch + totalManual;
    const activeDays = byDate.size;
    const avgDeed = deeds.length > 0 ? (totalRaw + totalKhoroch) / deeds.length : 0;
    const avgDay = activeDays > 0 ? grandTotal / activeDays : 0;

    if (kpiDeedsEl) kpiDeedsEl.textContent = enToBnDigits(deeds.length);
    if (kpiClientsEl) kpiClientsEl.textContent = enToBnDigits(clients.length);
    if (kpiRawEl) kpiRawEl.textContent = `${formatMoney(totalRaw, true)} ৳`;
    if (kpiKhorochEl) kpiKhorochEl.textContent = `${formatMoney(totalKhoroch, true)} ৳`;
    if (kpiManualEl) kpiManualEl.textContent = `${formatMoney(totalManual, true)} ৳`;
    if (kpiGrandEl) kpiGrandEl.textContent = `${formatMoney(grandTotal, true)} ৳`;
    if (kpiAvgDeedEl) kpiAvgDeedEl.textContent = `${formatMoney(avgDeed, true)} ৳`;
    if (kpiAvgDayEl) kpiAvgDayEl.textContent = `${formatMoney(avgDay, true)} ৳`;

    // Render Deed Type Breakdown with relative bars
    if (byTypeEl) {
      byTypeEl.innerHTML = '';
      const rows = Array.from(byType.values()).sort((a, b) => b.total - a.total);
      if (rows.length === 0) {
        byTypeEl.innerHTML = '<p class="history-empty">এখনো কোনো দলিল সংরক্ষিত নেই।</p>';
      } else {
        const maxVal = Math.max(...rows.map((r) => r.total), 1);
        for (const r of rows) {
          const pct = Math.max(4, Math.round((r.total / maxVal) * 100));
          const div = document.createElement('div');
          div.className = 'ana-bar-item';
          div.innerHTML = `
            <div class="ana-bar-head">
              <span class="dash-item-title">${r.label}</span>
              <span class="dash-item-sub">${enToBnDigits(r.count)}টি • <strong>${formatMoney(r.total, true)} ৳</strong></span>
            </div>
            <div class="ana-bar-track">
              <div class="ana-bar-fill" style="width:${pct}%"></div>
            </div>
          `;
          byTypeEl.appendChild(div);
        }
      }
    }

    // Render Client Breakdown
    if (byClientEl) {
      byClientEl.innerHTML = '';
      const rows = Array.from(byClient.values()).sort((a, b) => b.total - a.total);
      if (rows.length === 0) {
        byClientEl.innerHTML = '<p class="history-empty">কোনো ক্লায়েন্টের ডেটা নেই।</p>';
      } else {
        for (const r of rows) {
          const div = document.createElement('div');
          div.className = 'dash-item';
          div.innerHTML = `
            <div class="dash-item-meta">
              <span class="dash-item-title">${r.name}</span>
              <span class="dash-item-sub">দলিল: ${enToBnDigits(r.deeds)}টি • র: ${formatMoney(r.raw, true)} ৳ • খরচ: ${formatMoney(r.khoroch + r.manual, true)} ৳</span>
            </div>
            <div class="dash-item-right">
              <strong>${formatMoney(r.total, true)} ৳</strong>
            </div>
          `;
          byClientEl.appendChild(div);
        }
      }
    }

    // Render Date-wise Breakdown across all clients
    if (byDateEl) {
      byDateEl.innerHTML = '';
      const rows = Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
      if (rows.length === 0) {
        byDateEl.innerHTML = '<p class="history-empty">কোনো তারিখভিত্তিক রেকর্ড নেই।</p>';
      } else {
        for (const r of rows) {
          const div = document.createElement('div');
          div.className = 'dash-item';
          div.innerHTML = `
            <div class="dash-item-meta">
              <span class="dash-item-title">${enToBnDigits(r.date)}</span>
              <span class="dash-item-sub">দলিল: ${enToBnDigits(r.deeds)}টি • র: ${formatMoney(r.raw, true)} ৳ • দলিল খরচ: ${formatMoney(r.khoroch, true)} ৳ • ম্যানুয়াল: ${formatMoney(r.manual, true)} ৳</span>
            </div>
            <div class="dash-item-right">
              <strong>${formatMoney(r.total, true)} ৳</strong>
            </div>
          `;
          byDateEl.appendChild(div);
        }
      }
    }
  }

  return { refreshAnalysis };
}
