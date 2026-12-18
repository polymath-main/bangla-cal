import {
  createClient,
  listClients,
  updateClient,
  deleteClient,
  createDeedWithCalculation,
  listDeedsByClient,
  updateDeedKhoroch,
  deleteDeed,
  addExpense,
  listExpensesByClient,
  deleteExpense,
  EXPENSE_TYPES,
  getLocalDateString
} from './models/index.js';
import { bnToEnDigits, enToBnDigits } from './normalizer.js';
import { formatMoney } from './formatter.js';

function cleanNumericInput(val) {
  const raw = bnToEnDigits(String(val || '')).replace(/[^0-9.]/g, '');
  const parts = raw.split('.');
  return parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : raw;
}

export function initClientController({
  getActiveProfile,
  getCurrentManualValues,
  getCurrentRawTotal,
  onClientsChanged,
  setStatus
}) {
  const dashClientSelect = document.getElementById('dashClientSelect');
  const dashDateInput = document.getElementById('dashDateInput');
  const newClientNameInput = document.getElementById('newClientName');
  const newClientPhoneInput = document.getElementById('newClientPhone');
  const newClientKhorochInput = document.getElementById('newClientKhoroch');
  const addClientBtn = document.getElementById('addClientBtn');
  const editClientDefaultKhorochInput = document.getElementById('editClientDefaultKhoroch');
  const saveClientKhorochBtn = document.getElementById('saveClientKhorochBtn');
  const deleteClientBtn = document.getElementById('deleteClientBtn');
  const calcTagClientSelect = document.getElementById('calcTagClientSelect');
  const tagDeedDateInput = document.getElementById('tagDeedDate');
  const tagDeedKhorochInput = document.getElementById('tagDeedKhoroch');
  const tagSaveDeedBtn = document.getElementById('tagSaveDeedBtn');

  const manualExpTitleInput = document.getElementById('manualExpTitle');
  const manualExpAmountInput = document.getElementById('manualExpAmount');
  const addManualExpBtn = document.getElementById('addManualExpBtn');

  const dashDeedList = document.getElementById('dashDeedList');
  const dashExpenseList = document.getElementById('dashExpenseList');
  const dashDailyTotalsList = document.getElementById('dashDailyTotalsList');
  const dashRawTotalEl = document.getElementById('dashRawTotal');
  const dashKhorochTotalEl = document.getElementById('dashKhorochTotal');
  const dashManualExpTotalEl = document.getElementById('dashManualExpTotal');
  const dashGrandTotalEl = document.getElementById('dashGrandTotal');

  const today = getLocalDateString();
  if (dashDateInput && !dashDateInput.value) dashDateInput.value = today;
  if (tagDeedDateInput && !tagDeedDateInput.value) tagDeedDateInput.value = today;

  let clientsCache = [];

  async function refreshClients(selectClientId = null) {
    clientsCache = await listClients();
    const prevDash = selectClientId || (dashClientSelect ? dashClientSelect.value : '');
    const prevTag = selectClientId || (calcTagClientSelect ? calcTagClientSelect.value : '');

    if (dashClientSelect) {
      dashClientSelect.innerHTML = '';
      if (clientsCache.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = 'কোনো ক্লায়েন্ট নেই';
        dashClientSelect.appendChild(opt);
      } else {
        for (const c of clientsCache) {
          const opt = document.createElement('option');
          opt.value = c.clientId;
          opt.textContent = c.phone ? `${c.name} (${enToBnDigits(c.phone)})` : c.name;
          if (c.clientId === prevDash) opt.selected = true;
          dashClientSelect.appendChild(opt);
        }
      }
    }

    if (calcTagClientSelect) {
      calcTagClientSelect.innerHTML = '';
      const emptyOpt = document.createElement('option');
      emptyOpt.value = '';
      emptyOpt.textContent = '— ক্লায়েন্ট ট্যাগ করুন (ঐচ্ছিক) —';
      calcTagClientSelect.appendChild(emptyOpt);
      for (const c of clientsCache) {
        const opt = document.createElement('option');
        opt.value = c.clientId;
        opt.textContent = c.name;
        if (c.clientId === prevTag) opt.selected = true;
        calcTagClientSelect.appendChild(opt);
      }
    }

    if (onClientsChanged) onClientsChanged(clientsCache);
    await renderDashboard();
  }

  async function renderDashboard() {
    const clientId = dashClientSelect ? dashClientSelect.value : '';
    const selectedDate = dashDateInput ? dashDateInput.value : '';

    if (!clientId) {
      if (dashDeedList) dashDeedList.innerHTML = '<p class="history-empty">প্রথমে একজন ক্লায়েন্ট যোগ বা নির্বাচন করুন।</p>';
      if (dashExpenseList) dashExpenseList.innerHTML = '<p class="history-empty">কোনো খরচ নেই।</p>';
      if (dashDailyTotalsList) dashDailyTotalsList.innerHTML = '<p class="history-empty">কোনো দিনভিত্তিক হিসাব নেই।</p>';
      if (dashRawTotalEl) dashRawTotalEl.textContent = '০.০০ ৳';
      if (dashKhorochTotalEl) dashKhorochTotalEl.textContent = '০.০০ ৳';
      if (dashManualExpTotalEl) dashManualExpTotalEl.textContent = '০.০০ ৳';
      if (dashGrandTotalEl) dashGrandTotalEl.textContent = '০.০০ ৳';
      return;
    }

    const deeds = await listDeedsByClient(clientId, selectedDate || null);
    const expenses = await listExpensesByClient(clientId, selectedDate || null);

    let sumRaw = 0;
    let sumKhoroch = 0;
    let sumManual = 0;

    if (dashDeedList) {
      dashDeedList.innerHTML = '';
      if (deeds.length === 0) {
        dashDeedList.innerHTML = '<p class="history-empty">এই তারিখে কোনো দলিল নেই।</p>';
      } else {
        for (const { deed, calculation } of deeds) {
          const deedRaw = Number(calculation.rawTotal || 0);
          const deedKhoroch = Number(calculation.extraExpense || 0);
          const deedTotal = deedRaw + deedKhoroch;
          sumRaw += deedRaw;
          sumKhoroch += deedKhoroch;

          const row = document.createElement('div');
          row.className = 'dash-item';
          row.innerHTML = `
            <div class="dash-item-meta">
              <span class="dash-item-title">${deed.title || deed.deedType}</span>
              <span class="dash-item-sub">মূল্য: ${formatMoney(deed.deedValue, true)} ৳ • স্ট্যাম্প: ${formatMoney(deed.stampAttached, true)} ৳ • তারিখ: ${enToBnDigits(deed.date || '')}</span>
              <span class="dash-item-sub">র হিসাব: ${formatMoney(deedRaw, true)} ৳ + খরচ: ${formatMoney(deedKhoroch, true)} ৳</span>
            </div>
            <div class="dash-item-right">
              <strong>${formatMoney(deedTotal, true)} ৳</strong>
              <div class="inline-khoroch-edit">
                <input type="text" inputmode="decimal" class="khoroch-edit-input" value="${deedKhoroch}" data-khoroch-input="${deed.deedId}" aria-label="খরচ পরিবর্তন" />
                <button type="button" class="btn secondary btn-sm" data-save-khoroch="${deed.deedId}">আপডেট</button>
                <button type="button" class="btn ghost btn-sm" data-del-deed="${deed.deedId}">মুছুন</button>
              </div>
            </div>
          `;
          const khorochInputEl = row.querySelector(`[data-khoroch-input="${deed.deedId}"]`);
          khorochInputEl.addEventListener('input', () => {
            khorochInputEl.value = cleanNumericInput(khorochInputEl.value);
          });
          row.querySelector(`[data-save-khoroch="${deed.deedId}"]`).addEventListener('click', async () => {
            const newVal = Number(cleanNumericInput(khorochInputEl.value || 0)) || 0;
            await updateDeedKhoroch(deed.deedId, newVal);
            await renderDashboard();
            if (setStatus) setStatus('খরচ আপডেট করা হয়েছে।');
          });
          row.querySelector(`[data-del-deed="${deed.deedId}"]`).addEventListener('click', async () => {
            await deleteDeed(deed.deedId);
            await renderDashboard();
          });
          dashDeedList.appendChild(row);
        }
      }
    }

    if (dashExpenseList) {
      dashExpenseList.innerHTML = '';
      if (expenses.length === 0) {
        dashExpenseList.innerHTML = '<p class="history-empty">এই তারিখে কোনো ম্যানুয়াল খরচ নেই।</p>';
      } else {
        for (const exp of expenses) {
          sumManual += Number(exp.amount || 0);
          const row = document.createElement('div');
          row.className = 'dash-item';
          row.innerHTML = `
            <div class="dash-item-meta">
              <span class="dash-item-title">${exp.title}</span>
              <span class="dash-item-sub">তারিখ: ${enToBnDigits(exp.date)} • ${exp.type === EXPENSE_TYPES.DEED_KHOROCH ? 'দলিল খরচ' : 'ম্যানুয়াল খরচ'}</span>
            </div>
            <div class="dash-item-right">
              <strong>${formatMoney(exp.amount, true)} ৳</strong>
              <button type="button" class="btn ghost btn-sm" data-del-exp="${exp.expenseId}">মুছুন</button>
            </div>
          `;
          row.querySelector(`[data-del-exp="${exp.expenseId}"]`).addEventListener('click', async () => {
            await deleteExpense(exp.expenseId);
            await renderDashboard();
          });
          dashExpenseList.appendChild(row);
        }
      }
    }

    const grandTotal = sumRaw + sumKhoroch + sumManual;
    if (dashRawTotalEl) dashRawTotalEl.textContent = `${formatMoney(sumRaw, true)} ৳`;
    if (dashKhorochTotalEl) dashKhorochTotalEl.textContent = `${formatMoney(sumKhoroch, true)} ৳`;
    if (dashManualExpTotalEl) dashManualExpTotalEl.textContent = `${formatMoney(sumManual, true)} ৳`;
    if (dashGrandTotalEl) dashGrandTotalEl.textContent = `${formatMoney(grandTotal, true)} ৳`;

    const activeClient = clientsCache.find((c) => c.clientId === clientId);
    if (editClientDefaultKhorochInput) {
      editClientDefaultKhorochInput.value = activeClient && activeClient.defaultKhoroch ? String(activeClient.defaultKhoroch) : '';
    }

    // Render Total Expenses Per Day for this client across all dates
    if (dashDailyTotalsList) {
      const [allClientDeeds, allClientExpenses] = await Promise.all([
        listDeedsByClient(clientId, null),
        listExpensesByClient(clientId, null)
      ]);
      const dayMap = new Map();
      const ensureDay = (dStr) => {
        if (!dayMap.has(dStr)) {
          dayMap.set(dStr, { date: dStr, deeds: 0, raw: 0, khoroch: 0, manual: 0, total: 0 });
        }
        return dayMap.get(dStr);
      };
      for (const { deed, calculation } of allClientDeeds) {
        const dStr = deed.date || getLocalDateString(deed.createdAt);
        const day = ensureDay(dStr);
        const raw = Number(calculation.rawTotal || 0);
        const khoroch = Number(calculation.extraExpense || 0);
        day.deeds += 1;
        day.raw += raw;
        day.khoroch += khoroch;
        day.total += raw + khoroch;
      }
      for (const exp of allClientExpenses) {
        const dStr = exp.date || getLocalDateString(exp.createdAt);
        const day = ensureDay(dStr);
        const amt = Number(exp.amount || 0);
        day.manual += amt;
        day.total += amt;
      }
      const dayRows = Array.from(dayMap.values()).sort((a, b) => b.date.localeCompare(a.date));
      dashDailyTotalsList.innerHTML = '';
      if (dayRows.length === 0) {
        dashDailyTotalsList.innerHTML = '<p class="history-empty">এখনো কোনো দিনভিত্তিক হিসাব নেই।</p>';
      } else {
        for (const r of dayRows) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `history-item${r.date === selectedDate ? ' active-day' : ''}`;
          btn.innerHTML = `
            <div class="history-meta">
              <span class="history-title">${enToBnDigits(r.date)}</span>
              <span class="history-time">দলিল: ${enToBnDigits(r.deeds)}টি • র: ${formatMoney(r.raw, true)} ৳ • খরচ: ${formatMoney(r.khoroch + r.manual, true)} ৳</span>
            </div>
            <span class="history-total">${formatMoney(r.total, true)} ৳</span>
          `;
          btn.addEventListener('click', () => {
            if (dashDateInput) dashDateInput.value = r.date;
            renderDashboard();
          });
          dashDailyTotalsList.appendChild(btn);
        }
      }
    }
  }

  if (newClientKhorochInput) {
    newClientKhorochInput.addEventListener('input', () => {
      newClientKhorochInput.value = cleanNumericInput(newClientKhorochInput.value);
    });
  }

  if (editClientDefaultKhorochInput) {
    editClientDefaultKhorochInput.addEventListener('input', () => {
      editClientDefaultKhorochInput.value = cleanNumericInput(editClientDefaultKhorochInput.value);
    });
  }

  if (saveClientKhorochBtn) {
    saveClientKhorochBtn.addEventListener('click', async () => {
      const clientId = dashClientSelect ? dashClientSelect.value : '';
      if (!clientId) return;
      const defaultKhoroch = Number(cleanNumericInput(editClientDefaultKhorochInput?.value || 0)) || 0;
      await updateClient(clientId, { defaultKhoroch });
      await refreshClients(clientId);
      if (setStatus) setStatus('ক্লায়েন্টের ডিফল্ট খরচ আপডেট হয়েছে।');
    });
  }

  if (addClientBtn) {
    addClientBtn.addEventListener('click', async () => {
      const name = newClientNameInput ? newClientNameInput.value.trim() : '';
      const phone = newClientPhoneInput ? newClientPhoneInput.value.trim() : '';
      const defaultKhoroch = Number(cleanNumericInput(newClientKhorochInput?.value || 0)) || 0;
      if (!name) {
        if (setStatus) setStatus('ক্লায়েন্টের নাম লিখুন।');
        return;
      }
      try {
        const created = await createClient({ name, phone, defaultKhoroch });
        if (newClientNameInput) newClientNameInput.value = '';
        if (newClientPhoneInput) newClientPhoneInput.value = '';
        if (newClientKhorochInput) newClientKhorochInput.value = '';
        await refreshClients(created.clientId);
        if (setStatus) setStatus(`"${created.name}" ক্লায়েন্ট যোগ হয়েছে।`);
      } catch (err) {
        if (setStatus) setStatus(`ত্রুটি: ${err.message}`);
      }
    });
  }

  if (deleteClientBtn) {
    deleteClientBtn.addEventListener('click', async () => {
      const clientId = dashClientSelect ? dashClientSelect.value : '';
      if (!clientId) return;
      await deleteClient(clientId);
      await refreshClients();
      if (setStatus) setStatus('ক্লায়েন্ট ও তার সংশ্লিষ্ট হিসাব মুছে ফেলা হয়েছে।');
    });
  }

  if (dashClientSelect) dashClientSelect.addEventListener('change', renderDashboard);
  if (dashDateInput) dashDateInput.addEventListener('change', renderDashboard);

  if (tagDeedKhorochInput) {
    tagDeedKhorochInput.addEventListener('input', () => {
      tagDeedKhorochInput.value = cleanNumericInput(tagDeedKhorochInput.value);
    });
  }

  if (manualExpAmountInput) {
    manualExpAmountInput.addEventListener('input', () => {
      manualExpAmountInput.value = cleanNumericInput(manualExpAmountInput.value);
    });
  }

  if (calcTagClientSelect) {
    calcTagClientSelect.addEventListener('change', () => {
      const selectedId = calcTagClientSelect.value;
      const client = clientsCache.find((c) => c.clientId === selectedId);
      if (tagDeedKhorochInput) {
        tagDeedKhorochInput.value = client && client.defaultKhoroch ? String(client.defaultKhoroch) : '';
      }
    });
  }

  if (tagSaveDeedBtn) {
    tagSaveDeedBtn.addEventListener('click', async () => {
      const clientId = calcTagClientSelect ? calcTagClientSelect.value : '';
      if (!clientId) {
        if (setStatus) setStatus('দলিল সেভ করতে প্রথমে একজন ক্লায়েন্ট ট্যাগ করুন।');
        return;
      }
      const client = clientsCache.find((c) => c.clientId === clientId);
      const profile = getActiveProfile();
      const vars = getCurrentManualValues();
      const rawKhoroch = tagDeedKhorochInput ? cleanNumericInput(tagDeedKhorochInput.value) : '';
      const extraExpense = rawKhoroch !== '' ? Number(rawKhoroch) : Number(client?.defaultKhoroch || 0);
      const date = tagDeedDateInput?.value || getLocalDateString();

      try {
        await createDeedWithCalculation({
          clientId,
          profileId: profile.id,
          deedType: profile.ttm_deed_type || 'SALE_TOWN',
          title: profile.profile_name,
          propertyDetails: {
            landArea: Number(vars['জমির_পরিমাণ'] || 0)
          },
          deedValue: Number(vars['মূল্য'] || 0),
          stampAttached: Number(vars['স্ট্যাম্প'] || 0),
          squareFeet: Number(vars['স্কয়ার_ফিট'] || 0),
          perDsmPrice: Number(vars['শতাংশ_দাম'] || 0),
          extraExpense,
          date
        });
        if (tagDeedKhorochInput) tagDeedKhorochInput.value = '';
        await refreshClients(clientId);
        if (setStatus) setStatus('দলিল ও খরচ ক্লায়েন্টের ড্যাশবোর্ডে সেভ হয়েছে।');
      } catch (err) {
        if (setStatus) setStatus(`ত্রুটি: ${err.message}`);
      }
    });
  }

  if (addManualExpBtn) {
    addManualExpBtn.addEventListener('click', async () => {
      const clientId = dashClientSelect ? dashClientSelect.value : '';
      if (!clientId) {
        if (setStatus) setStatus('খরচ যোগ করতে একজন ক্লায়েন্ট নির্বাচন করুন।');
        return;
      }
      const title = manualExpTitleInput ? manualExpTitleInput.value.trim() : '';
      const amount = Number(cleanNumericInput(manualExpAmountInput?.value || 0));
      const date = dashDateInput?.value || getLocalDateString();

      try {
        await addExpense({
          clientId,
          title: title || 'অন্যান্য খরচ',
          amount,
          type: EXPENSE_TYPES.MANUAL,
          date
        });
        if (manualExpTitleInput) manualExpTitleInput.value = '';
        if (manualExpAmountInput) manualExpAmountInput.value = '';
        await renderDashboard();
        if (setStatus) setStatus('ম্যানুয়াল খরচ যোগ হয়েছে।');
      } catch (err) {
        if (setStatus) setStatus(`ত্রুটি: ${err.message}`);
      }
    });
  }

  refreshClients();

  return {
    refreshClients,
    renderDashboard
  };
}
