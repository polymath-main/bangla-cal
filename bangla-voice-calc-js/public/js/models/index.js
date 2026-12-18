export { openAppDB, STORES, generateId } from './db.js';
export {
  normalizeClientData,
  createClient,
  getClient,
  listClients,
  updateClient,
  deleteClient
} from './client-model.js';
export {
  DEED_STATUS,
  createDeedEntity,
  computeDeedCalculation,
  createDeedWithCalculation,
  listDeedsByClient,
  deleteDeed,
  getClientLedgerSummary
} from './deed-model.js';
