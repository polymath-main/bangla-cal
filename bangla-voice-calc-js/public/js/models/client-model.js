import { openAppDB, STORES, generateId } from './db.js';

export function normalizeClientData(data = {}) {
  const now = Date.now();
  return {
    clientId: data.clientId || generateId('cli'),
    name: String(data.name || '').trim(),
    phone: String(data.phone || '').trim(),
    nid: String(data.nid || '').trim(),
    address: String(data.address || '').trim(),
    defaultKhoroch: Number(data.defaultKhoroch || 0) || 0,
    createdAt: data.createdAt || now,
    updatedAt: now
  };
}

export async function createClient(data) {
  const client = normalizeClientData(data);
  if (!client.name) {
    throw new Error('ক্লায়েন্টের নাম আবশ্যক।');
  }

  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CLIENTS, 'readwrite');
    tx.objectStore(STORES.CLIENTS).add(client);
    tx.oncomplete = () => resolve(client);
    tx.onerror = () => reject(tx.error);
  });
}

export async function getClient(clientId) {
  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CLIENTS, 'readonly');
    const req = tx.objectStore(STORES.CLIENTS).get(clientId);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function listClients() {
  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CLIENTS, 'readonly');
    const req = tx.objectStore(STORES.CLIENTS).getAll();
    req.onsuccess = () => {
      const items = (req.result || []).sort((a, b) => b.updatedAt - a.updatedAt);
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function updateClient(clientId, patch = {}) {
  const existing = await getClient(clientId);
  if (!existing) {
    throw new Error('ক্লায়েন্ট খুঁজে পাওয়া যায়নি।');
  }

  const updated = normalizeClientData({
    ...existing,
    ...patch,
    clientId: existing.clientId,
    createdAt: existing.createdAt
  });
  if (!updated.name) {
    throw new Error('ক্লায়েন্টের নাম আবশ্যক।');
  }

  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CLIENTS, 'readwrite');
    tx.objectStore(STORES.CLIENTS).put(updated);
    tx.oncomplete = () => resolve(updated);
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteClient(clientId) {
  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.CLIENTS, STORES.DEEDS, STORES.CALCULATIONS, STORES.EXPENSES], 'readwrite');
    tx.objectStore(STORES.CLIENTS).delete(clientId);

    const deedIdx = tx.objectStore(STORES.DEEDS).index('clientId');
    const deedReq = deedIdx.getAllKeys(clientId);
    deedReq.onsuccess = () => {
      const store = tx.objectStore(STORES.DEEDS);
      for (const key of deedReq.result || []) store.delete(key);
    };

    const calcIdx = tx.objectStore(STORES.CALCULATIONS).index('clientId');
    const calcReq = calcIdx.getAllKeys(clientId);
    calcReq.onsuccess = () => {
      const store = tx.objectStore(STORES.CALCULATIONS);
      for (const key of calcReq.result || []) store.delete(key);
    };

    const expIdx = tx.objectStore(STORES.EXPENSES).index('clientId');
    const expReq = expIdx.getAllKeys(clientId);
    expReq.onsuccess = () => {
      const store = tx.objectStore(STORES.EXPENSES);
      for (const key of expReq.result || []) store.delete(key);
    };

    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}
