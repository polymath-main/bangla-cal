import { openAppDB, STORES, generateId, getLocalDateString } from './db.js';

export const EXPENSE_TYPES = {
  DEED_KHOROCH: 'DEED_KHOROCH',
  MANUAL: 'MANUAL'
};

export function createExpenseEntity(data = {}) {
  const now = Date.now();
  return {
    expenseId: data.expenseId || generateId('exp'),
    clientId: data.clientId || null,
    deedId: data.deedId || null,
    title: String(data.title || '').trim() || 'অন্যান্য খরচ',
    amount: Number(data.amount || 0),
    type: data.type || EXPENSE_TYPES.MANUAL,
    date: data.date || getLocalDateString(now),
    note: String(data.note || '').trim(),
    createdAt: data.createdAt || now
  };
}

export async function addExpense(data) {
  if (!data?.clientId) {
    throw new Error('খরচের জন্য ক্লায়েন্ট নির্বাচন করা আবশ্যক।');
  }
  const expense = createExpenseEntity(data);
  if (Number.isNaN(expense.amount) || expense.amount <= 0) {
    throw new Error('সঠিক খরচের পরিমাণ দিন।');
  }

  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.EXPENSES, STORES.CLIENTS], 'readwrite');
    tx.objectStore(STORES.EXPENSES).add(expense);

    const clientStore = tx.objectStore(STORES.CLIENTS);
    const req = clientStore.get(expense.clientId);
    req.onsuccess = () => {
      if (req.result) {
        clientStore.put({ ...req.result, updatedAt: Date.now() });
      }
    };

    tx.oncomplete = () => resolve(expense);
    tx.onerror = () => reject(tx.error);
  });
}

export async function listExpensesByClient(clientId, date = null) {
  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.EXPENSES, 'readonly');
    const req = tx.objectStore(STORES.EXPENSES).index('clientId').getAll(clientId);

    req.onsuccess = () => {
      let items = req.result || [];
      if (date) {
        items = items.filter((e) => e.date === date);
      }
      items.sort((a, b) => b.createdAt - a.createdAt);
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function listAllExpenses() {
  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.EXPENSES, 'readonly');
    const req = tx.objectStore(STORES.EXPENSES).getAll();
    req.onsuccess = () => {
      const items = (req.result || []).sort((a, b) => b.createdAt - a.createdAt);
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteExpense(expenseId) {
  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.EXPENSES, 'readwrite');
    tx.objectStore(STORES.EXPENSES).delete(expenseId);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}
