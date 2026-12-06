import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTransaction,
  buildMutationReportRows,
  computeCategorySummary,
  computeDailyFlow,
  computeDashboardMetrics,
  computeItemRecap,
  deleteItem,
  filterItems,
  filterTransactions,
  generateReferenceCode,
  getEndingStockAtDate,
  getLowStockAlerts,
  getStockStatus,
  itemsToCsv,
  revertTransaction,
  transactionsToCsv,
  upsertItem,
} from './warehouseLogic';
import { createSeedWarehouseState } from '../data/seedData';

const FIXED_DATE = '2026-12-05';

test('getStockStatus classifies habis, menipis, and aman accurately', () => {
  assert.equal(getStockStatus(0, 10), 'habis');
  assert.equal(getStockStatus(10, 10), 'menipis');
  assert.equal(getStockStatus(5, 10), 'menipis');
  assert.equal(getStockStatus(11, 10), 'aman');
});

test('upsertItem adds new item, rejects duplicate SKU, and edits preserving stock', () => {
  const state = createSeedWarehouseState(FIXED_DATE);

  const created = upsertItem(
    state,
    {
      sku: 'atk-900',
      name: 'Kertas HVS A4 80gr',
      category: 'ATK & Operasional',
      unit: 'Rim',
      location: 'Rak E-04',
      stock: 40,
      minStock: 10,
      unitPrice: 55000,
    },
    undefined,
    '2026-12-05T10:00:00.000Z',
  );

  assert.equal(created.ok, true);
  if (!created.ok) return;
  assert.equal(created.item.sku, 'ATK-900');
  assert.equal(created.state.items.length, state.items.length + 1);

  const duplicate = upsertItem(created.state, {
    sku: 'ATK-900',
    name: 'Duplikat',
    category: 'ATK & Operasional',
    unit: 'Rim',
    location: 'Rak E-05',
    stock: 5,
    minStock: 2,
    unitPrice: 10000,
  });
  assert.equal(duplicate.ok, false);
  if (duplicate.ok) return;
  assert.ok(duplicate.errors.sku);

  const edited = upsertItem(
    created.state,
    {
      sku: 'ATK-900',
      name: 'Kertas HVS A4 80gr Premium',
      category: 'ATK & Operasional',
      unit: 'Rim',
      location: 'Rak E-09',
      stock: 999, // editing metadata must preserve existing stock
      minStock: 15,
      unitPrice: 60000,
    },
    created.item.id,
  );
  assert.equal(edited.ok, true);
  if (!edited.ok) return;
  assert.equal(edited.item.name, 'Kertas HVS A4 80gr Premium');
  assert.equal(edited.item.stock, 40);
  assert.equal(edited.item.minStock, 15);
});

test('applyTransaction updates stock on incoming and outgoing, rejecting outgoing above available stock', () => {
  const state = createSeedWarehouseState(FIXED_DATE);
  const target = state.items.find((i) => i.id === 'item-001')!; // stock 42

  const incoming = applyTransaction(
    state,
    {
      type: 'in',
      itemId: target.id,
      quantity: 18,
      referenceCode: 'MSK-20261205-099',
      counterparty: 'PT Sumber Baru',
      date: FIXED_DATE,
      notes: 'Tambah stok',
    },
    '2026-12-05T12:00:00.000Z',
  );

  assert.equal(incoming.ok, true);
  if (!incoming.ok) return;
  const afterIn = incoming.state.items.find((i) => i.id === target.id)!;
  assert.equal(afterIn.stock, 60);
  assert.equal(incoming.transaction.stockBefore, 42);
  assert.equal(incoming.transaction.stockAfter, 60);

  const invalidOut = applyTransaction(incoming.state, {
    type: 'out',
    itemId: target.id,
    quantity: 61,
    referenceCode: 'KLR-20261205-099',
    counterparty: 'Cabang Bali',
    date: FIXED_DATE,
    notes: '',
  });
  assert.equal(invalidOut.ok, false);
  if (invalidOut.ok) return;
  assert.match(invalidOut.errors.quantity, /melebihi stok tersedia/i);

  const validOut = applyTransaction(incoming.state, {
    type: 'out',
    itemId: target.id,
    quantity: 15,
    referenceCode: 'KLR-20261205-099',
    counterparty: 'Cabang Bali',
    date: FIXED_DATE,
    notes: 'Pengiriman reguler',
  });
  assert.equal(validOut.ok, true);
  if (!validOut.ok) return;
  const afterOut = validOut.state.items.find((i) => i.id === target.id)!;
  assert.equal(afterOut.stock, 45);
});

test('revertTransaction restores stock and prevents negative stock on unsafe incoming revert', () => {
  const state = createSeedWarehouseState(FIXED_DATE);
  const item = state.items.find((i) => i.id === 'item-005')!; // stock 6

  // Record incoming +10 -> stock 16, then outgoing -12 -> stock 4
  const step1 = applyTransaction(state, {
    type: 'in',
    itemId: item.id,
    quantity: 10,
    referenceCode: 'MSK-TEST-001',
    counterparty: 'Supplier A',
    date: FIXED_DATE,
    notes: '',
  });
  assert.equal(step1.ok, true);
  if (!step1.ok) return;

  const step2 = applyTransaction(step1.state, {
    type: 'out',
    itemId: item.id,
    quantity: 12,
    referenceCode: 'KLR-TEST-001',
    counterparty: 'Cabang B',
    date: FIXED_DATE,
    notes: '',
  });
  assert.equal(step2.ok, true);
  if (!step2.ok) return;

  // Reverting +10 when stock is 4 would yield -6 -> must fail
  const unsafeRevert = revertTransaction(step2.state, step1.transaction.id);
  assert.equal(unsafeRevert.ok, false);

  // Reverting -12 first restores stock to 16 -> succeeds
  const safeRevertOut = revertTransaction(step2.state, step2.transaction.id);
  assert.equal(safeRevertOut.ok, true);
  if (!safeRevertOut.ok) return;
  assert.equal(safeRevertOut.state.items.find((i) => i.id === item.id)!.stock, 16);

  // Now reverting +10 restores stock to 6 -> succeeds
  const safeRevertIn = revertTransaction(safeRevertOut.state, step1.transaction.id);
  assert.equal(safeRevertIn.ok, true);
  if (!safeRevertIn.ok) return;
  assert.equal(safeRevertIn.state.items.find((i) => i.id === item.id)!.stock, 6);
});

test('deleteItem removes item from master list cleanly', () => {
  const state = createSeedWarehouseState(FIXED_DATE);
  const res = deleteItem(state, 'item-010');
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.state.items.length, state.items.length - 1);
  assert.equal(
    res.state.items.some((i) => i.id === 'item-010'),
    false,
  );
});

test('analytics, reference generator, filtering, and CSV export behave deterministically', () => {
  const state = createSeedWarehouseState(FIXED_DATE);

  const nextInRef = generateReferenceCode('in', FIXED_DATE, state.transactions);
  assert.equal(nextInRef, 'MSK-20261205-002');

  const nextOutRef = generateReferenceCode('out', FIXED_DATE, state.transactions);
  assert.equal(nextOutRef, 'KLR-20261205-003');

  const metrics = computeDashboardMetrics(state.items, state.transactions, FIXED_DATE, 30);
  assert.equal(metrics.totalSku, 10);
  assert.equal(metrics.outOfStockCount, 1);
  assert.equal(metrics.lowStockCount, 3);
  assert.equal(metrics.todayInUnits, 20);
  assert.equal(metrics.todayOutUnits, 83);

  const flow = computeDailyFlow(state.transactions, 7, FIXED_DATE);
  assert.equal(flow.length, 7);
  assert.equal(flow[6].date, FIXED_DATE);
  assert.equal(flow[6].inUnits, 20);
  assert.equal(flow[6].outUnits, 83);

  const recap = computeItemRecap(state.items, state.transactions);
  const catSummary = computeCategorySummary(recap);
  assert.ok(catSummary.length > 0);

  const onlyOut = filterTransactions(state.transactions, { search: '', type: 'out' });
  assert.ok(onlyOut.every((tx) => tx.type === 'out'));

  const onlyEmpty = filterItems(state.items, { search: '', category: 'all', status: 'habis' });
  assert.equal(onlyEmpty.length, 1);
  assert.equal(onlyEmpty[0].sku, 'ATK-509');

  const txCsv = transactionsToCsv(state.transactions);
  assert.match(txCsv, /^Tanggal,No\. Referensi,Jenis/);
  assert.match(txCsv, /MSK-20261205-001/);

  const itemCsv = itemsToCsv(state.items);
  assert.match(itemCsv, /^SKU,Nama Barang,Kategori/);
  assert.match(itemCsv, /ELK-104/);
});

test('buildMutationReportRows and getEndingStockAtDate compute accurate ending period stock', () => {
  const state = createSeedWarehouseState(FIXED_DATE);
  // item-001 (ELK-104) has current stock 42, with +20 on 2026-12-05 (d0)
  // So at cutoff 2026-12-04 (d1), ending stock must be 42 - 20 = 22
  const item1 = state.items.find((i) => i.id === 'item-001')!;
  assert.equal(getEndingStockAtDate(item1, state.transactions, '2026-12-04'), 22);
  assert.equal(getEndingStockAtDate(item1, state.transactions, FIXED_DATE), 42);

  const reportRows = buildMutationReportRows(state.items, state.transactions, {
    dateFrom: '2026-12-01',
    dateTo: FIXED_DATE,
  });
  assert.ok(reportRows.length > 0);
  const firstRow = reportRows.find((r) => r.referenceCode === 'MSK-20261205-001')!;
  assert.equal(firstRow.inQuantity, 20);
  assert.equal(firstRow.outQuantity, 0);
  assert.equal(firstRow.endingPeriodStock, 42);
});

test('getLowStockAlerts prioritizes out-of-stock items and respects optional global threshold', () => {
  const state = createSeedWarehouseState(FIXED_DATE);
  const perItemAlerts = getLowStockAlerts(state.items, null);
  assert.equal(perItemAlerts.length, 4); // 1 habis (ATK-509) + 3 menipis
  assert.equal(perItemAlerts[0].severity, 'habis');
  assert.equal(perItemAlerts[0].item.sku, 'ATK-509');
  assert.ok(perItemAlerts[0].suggestedReorderQty >= 10);

  // Setting a higher global threshold (50) flags additional items below 50
  const higherThresholdAlerts = getLowStockAlerts(state.items, 50);
  assert.ok(higherThresholdAlerts.length > perItemAlerts.length);
  assert.equal(higherThresholdAlerts[0].severity, 'habis');
});
