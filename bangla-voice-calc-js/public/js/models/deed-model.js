import { openAppDB, STORES, generateId } from './db.js';
import { calculateTTM } from '../ttm-engine.js';

export const DEED_STATUS = {
  DRAFT: 'DRAFT',
  VERIFIED: 'VERIFIED',
  REGISTERED: 'REGISTERED',
  ARCHIVED: 'ARCHIVED'
};

export function createDeedEntity(data = {}) {
  const now = Date.now();
  const dateStr = data.date || (() => {
    const d = new Date(now);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();
  return {
    deedId: data.deedId || generateId('deed'),
    clientId: data.clientId,
    profileId: data.profileId || 'ttm_sale_town',
    deedType: data.deedType || 'SALE_TOWN',
    title: String(data.title || '').trim(),
    propertyDetails: {
      location: String(data.propertyDetails?.location || '').trim(),
      dagNo: String(data.propertyDetails?.dagNo || '').trim(),
      khatianNo: String(data.propertyDetails?.khatianNo || '').trim(),
      landArea: Number(data.propertyDetails?.landArea || 0)
    },
    deedValue: Number(data.deedValue || 0),
    stampAttached: Number(data.stampAttached || 0),
    extraExpense: Number(data.extraExpense || 0),
    squareFeet: Number(data.squareFeet || 0),
    perDsmPrice: Number(data.perDsmPrice || 0),
    date: dateStr,
    status: data.status || DEED_STATUS.DRAFT,
    createdAt: data.createdAt || now,
    updatedAt: now
  };
}

export function computeDeedCalculation(deed) {
  const varsMap = {
    'মূল্য': Number(deed.deedValue || 0),
    'স্ট্যাম্প': Number(deed.stampAttached || 0),
    'জমির_পরিমাণ': Number(deed.propertyDetails?.landArea || 0),
    'স্কয়ার_ফিট': Number(deed.squareFeet || 0),
    'শতাংশ_দাম': Number(deed.perDsmPrice || 0)
  };

  const ttmResult = calculateTTM(deed.deedType, varsMap, deed.title || deed.deedType);
  const extraExpense = Number(deed.extraExpense || 0);
  const rawTotal = Number(ttmResult.total_base || 0);
  const bankFeeTotal = 0;
  const statutoryTotal = rawTotal;
  const grandTotal = rawTotal + extraExpense;

  return {
    calcId: generateId('calc'),
    deedId: deed.deedId,
    clientId: deed.clientId,
    breakdown: ttmResult.breakdown,
    rawTotal,
    bankFeeTotal,
    statutoryTotal,
    extraExpense,
    grandTotal,
    calculatedAt: Date.now()
  };
}

export async function createDeedWithCalculation(data) {
  if (!data?.clientId) {
    throw new Error('দলিলের জন্য ক্লায়েন্ট নির্বাচন করা আবশ্যক।');
  }

  const deed = createDeedEntity(data);
  const calc = computeDeedCalculation(deed);

  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.DEEDS, STORES.CALCULATIONS, STORES.CLIENTS], 'readwrite');
    tx.objectStore(STORES.DEEDS).add(deed);
    tx.objectStore(STORES.CALCULATIONS).add(calc);

    const clientStore = tx.objectStore(STORES.CLIENTS);
    const clientReq = clientStore.get(deed.clientId);
    clientReq.onsuccess = () => {
      if (clientReq.result) {
        clientStore.put({ ...clientReq.result, updatedAt: Date.now() });
      }
    };

    tx.oncomplete = () => resolve({ deed, calculation: calc });
    tx.onerror = () => reject(tx.error);
  });
}

export async function listDeedsByClient(clientId, date = null) {
  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.DEEDS, STORES.CALCULATIONS], 'readonly');
    const deedReq = tx.objectStore(STORES.DEEDS).index('clientId').getAll(clientId);
    const calcReq = tx.objectStore(STORES.CALCULATIONS).index('clientId').getAll(clientId);

    tx.oncomplete = () => {
      const calcsByDeed = new Map();
      for (const c of calcReq.result || []) {
        const prev = calcsByDeed.get(c.deedId);
        if (!prev || c.calculatedAt >= prev.calculatedAt) {
          calcsByDeed.set(c.deedId, c);
        }
      }

      let deeds = deedReq.result || [];
      if (date) {
        deeds = deeds.filter((d) => {
          if (d.date) return d.date === date;
          const dt = new Date(d.createdAt);
          const fallback = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
          return fallback === date;
        });
      }

      const items = deeds
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((deed) => ({
          deed,
          calculation: calcsByDeed.get(deed.deedId) || computeDeedCalculation(deed)
        }));

      resolve(items);
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function updateDeedKhoroch(deedId, newKhoroch) {
  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.DEEDS, STORES.CALCULATIONS], 'readwrite');
    const deedStore = tx.objectStore(STORES.DEEDS);
    const deedReq = deedStore.get(deedId);

    deedReq.onsuccess = () => {
      const existing = deedReq.result;
      if (!existing) return;
      const updatedDeed = {
        ...existing,
        extraExpense: Math.max(0, Number(newKhoroch || 0) || 0),
        updatedAt: Date.now()
      };
      deedStore.put(updatedDeed);
      const calc = computeDeedCalculation(updatedDeed);
      tx.objectStore(STORES.CALCULATIONS).add(calc);
    };

    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteDeed(deedId) {
  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.DEEDS, STORES.CALCULATIONS], 'readwrite');
    tx.objectStore(STORES.DEEDS).delete(deedId);

    const calcReq = tx.objectStore(STORES.CALCULATIONS).index('deedId').getAllKeys(deedId);
    calcReq.onsuccess = () => {
      const calcStore = tx.objectStore(STORES.CALCULATIONS);
      for (const key of calcReq.result || []) calcStore.delete(key);
    };

    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export async function listAllDeedsWithCalculations() {
  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.DEEDS, STORES.CALCULATIONS], 'readonly');
    const deedReq = tx.objectStore(STORES.DEEDS).getAll();
    const calcReq = tx.objectStore(STORES.CALCULATIONS).getAll();

    tx.oncomplete = () => {
      const calcsByDeed = new Map();
      for (const c of calcReq.result || []) {
        const prev = calcsByDeed.get(c.deedId);
        if (!prev || c.calculatedAt >= prev.calculatedAt) {
          calcsByDeed.set(c.deedId, c);
        }
      }

      const items = (deedReq.result || [])
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((deed) => ({
          deed,
          calculation: calcsByDeed.get(deed.deedId) || computeDeedCalculation(deed)
        }));

      resolve(items);
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function getClientLedgerSummary(clientId) {
  const items = await listDeedsByClient(clientId);
  return items.reduce(
    (acc, { calculation }) => {
      acc.deedCount += 1;
      acc.rawTotal += Number(calculation.rawTotal || 0);
      acc.extraExpense += Number(calculation.extraExpense || 0);
      acc.grandTotal += Number(calculation.rawTotal || 0) + Number(calculation.extraExpense || 0);
      return acc;
    },
    {
      clientId,
      deedCount: 0,
      rawTotal: 0,
      bankFeeTotal: 0,
      statutoryTotal: 0,
      extraExpense: 0,
      grandTotal: 0
    }
  );
}
