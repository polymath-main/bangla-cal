const DB_NAME = 'BANGLA_CAL_DB';
const DB_VERSION = 2;

export const STORES = {
  HISTORY: 'history',
  CLIENTS: 'clients',
  DEEDS: 'deeds',
  CALCULATIONS: 'calculations'
};

export function openAppDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(STORES.HISTORY)) {
        db.createObjectStore(STORES.HISTORY, { keyPath: 'id', autoIncrement: true });
      }

      if (!db.objectStoreNames.contains(STORES.CLIENTS)) {
        const clientStore = db.createObjectStore(STORES.CLIENTS, { keyPath: 'clientId' });
        clientStore.createIndex('name', 'name', { unique: false });
        clientStore.createIndex('updatedAt', 'updatedAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.DEEDS)) {
        const deedStore = db.createObjectStore(STORES.DEEDS, { keyPath: 'deedId' });
        deedStore.createIndex('clientId', 'clientId', { unique: false });
        deedStore.createIndex('status', 'status', { unique: false });
        deedStore.createIndex('createdAt', 'createdAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.CALCULATIONS)) {
        const calcStore = db.createObjectStore(STORES.CALCULATIONS, { keyPath: 'calcId' });
        calcStore.createIndex('deedId', 'deedId', { unique: false });
        calcStore.createIndex('clientId', 'clientId', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
