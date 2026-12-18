export { openAppDB, STORES, generateId, getLocalDateString } from './db.js';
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
  listAllDeedsWithCalculations,
  updateDeedKhoroch,
  deleteDeed,
  getClientLedgerSummary
} from './deed-model.js';
export {
  EXPENSE_TYPES,
  createExpenseEntity,
  addExpense,
  listExpensesByClient,
  listAllExpenses,
  deleteExpense
} from './expense-model.js';
