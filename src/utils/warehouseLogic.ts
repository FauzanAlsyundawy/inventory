export type TransactionType = 'in' | 'out';
export type StockStatus = 'aman' | 'menipis' | 'habis';

export interface WarehouseItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  location: string;
  stock: number;
  minStock: number;
  unitPrice: number;
  updatedAt: string;
}

export interface StockTransaction {
  id: string;
  referenceCode: string;
  type: TransactionType;
  itemId: string;
  itemSku: string;
  itemName: string;
  unit: string;
  quantity: number;
  stockBefore: number;
  stockAfter: number;
  counterparty: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  notes: string;
}

export interface WarehouseState {
  items: WarehouseItem[];
  transactions: StockTransaction[];
}

export interface ItemFormInput {
  sku: string;
  name: string;
  category: string;
  unit: string;
  location: string;
  stock: number;
  minStock: number;
  unitPrice: number;
}

export interface TransactionFormInput {
  type: TransactionType;
  itemId: string;
  quantity: number;
  referenceCode: string;
  counterparty: string;
  date: string;
  notes: string;
}

export interface DashboardMetrics {
  totalSku: number;
  totalUnits: number;
  totalInventoryValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  periodInUnits: number;
  periodOutUnits: number;
  periodInCount: number;
  periodOutCount: number;
  todayInUnits: number;
  todayOutUnits: number;
}

export interface DailyFlowPoint {
  date: string;
  label: string;
  inUnits: number;
  outUnits: number;
  inCount: number;
  outCount: number;
}

export interface ItemRecapRow {
  itemId: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  location: string;
  currentStock: number;
  minStock: number;
  status: StockStatus;
  totalIn: number;
  totalOut: number;
  netChange: number;
  transactionCount: number;
  inventoryValue: number;
}

export interface CategorySummaryRow {
  category: string;
  skuCount: number;
  totalUnits: number;
  totalIn: number;
  totalOut: number;
  inventoryValue: number;
}

export const DEFAULT_CATEGORIES = [
  'Elektronik & Perangkat',
  'Bahan Baku',
  'Kemasan & Logistik',
  'Suku Cadang',
  'ATK & Operasional',
  'Perlengkapan Keselamatan',
] as const;

export const DEFAULT_UNITS = [
  'Unit',
  'Pcs',
  'Box',
  'Dus',
  'Roll',
  'Pack',
  'Rim',
  'Kg',
  'Liter',
  'Set',
] as const;

export function getTodayDateString(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateString(baseDateStr: string, offsetDays: number): string {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + offsetDays));
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getStockStatus(stock: number, minStock: number): StockStatus {
  if (stock <= 0) return 'habis';
  if (stock <= minStock) return 'menipis';
  return 'aman';
}

export function getStockStatusLabel(status: StockStatus): string {
  switch (status) {
    case 'habis':
      return 'Habis';
    case 'menipis':
      return 'Menipis';
    case 'aman':
      return 'Stok Aman';
  }
}

export function formatCurrencyIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumberID(value: number): string {
  return new Intl.NumberFormat('id-ID').format(value);
}

const SHORT_MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatDateID(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [year, month, day] = parts;
  const monthLabel = SHORT_MONTHS_ID[(month || 1) - 1] ?? '';
  return `${String(day).padStart(2, '0')} ${monthLabel} ${year}`;
}

export function formatShortDayID(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [, month, day] = parts;
  const monthLabel = SHORT_MONTHS_ID[(month || 1) - 1] ?? '';
  return `${String(day).padStart(2, '0')} ${monthLabel}`;
}

export function generateReferenceCode(
  type: TransactionType,
  dateStr: string,
  existingTransactions: StockTransaction[],
): string {
  const prefix = type === 'in' ? 'MSK' : 'KLR';
  const compactDate = dateStr.replace(/-/g, '');
  const basePrefix = `${prefix}-${compactDate}-`;
  let maxSeq = 0;

  for (const tx of existingTransactions) {
    if (tx.referenceCode.startsWith(basePrefix)) {
      const suffix = tx.referenceCode.slice(basePrefix.length);
      const parsed = Number.parseInt(suffix, 10);
      if (!Number.isNaN(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }

  return `${basePrefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

export function validateItemInput(
  input: ItemFormInput,
  existingItems: WarehouseItem[],
  editingId?: string,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const sku = input.sku.trim().toUpperCase();
  const name = input.name.trim();
  const category = input.category.trim();
  const unit = input.unit.trim();
  const location = input.location.trim();

  if (!sku) {
    errors.sku = 'Kode SKU wajib diisi.';
  } else if (sku.length < 3) {
    errors.sku = 'Kode SKU minimal 3 karakter.';
  } else {
    const duplicate = existingItems.find(
      (item) => item.sku.toUpperCase() === sku && item.id !== editingId,
    );
    if (duplicate) {
      errors.sku = `Kode SKU "${sku}" sudah digunakan oleh ${duplicate.name}.`;
    }
  }

  if (!name) {
    errors.name = 'Nama barang wajib diisi.';
  } else if (name.length < 2) {
    errors.name = 'Nama barang minimal 2 karakter.';
  }

  if (!category) {
    errors.category = 'Kategori barang wajib dipilih atau diisi.';
  }

  if (!unit) {
    errors.unit = 'Satuan barang wajib diisi.';
  }

  if (!location) {
    errors.location = 'Lokasi rak penyimpanan wajib diisi.';
  }

  if (!Number.isFinite(input.stock) || !Number.isInteger(input.stock) || input.stock < 0) {
    errors.stock = 'Stok harus berupa angka bulat 0 atau lebih.';
  }

  if (
    !Number.isFinite(input.minStock) ||
    !Number.isInteger(input.minStock) ||
    input.minStock < 0
  ) {
    errors.minStock = 'Batas stok minimum harus berupa angka bulat 0 atau lebih.';
  }

  if (!Number.isFinite(input.unitPrice) || input.unitPrice < 0) {
    errors.unitPrice = 'Harga satuan tidak boleh bernilai negatif.';
  }

  return errors;
}

export function validateTransactionInput(
  input: TransactionFormInput,
  items: WarehouseItem[],
): Record<string, string> {
  const errors: Record<string, string> = {};
  const item = items.find((entry) => entry.id === input.itemId);

  if (!input.itemId || !item) {
    errors.itemId = 'Pilih barang yang valid terlebih dahulu.';
  }

  if (
    !Number.isFinite(input.quantity) ||
    !Number.isInteger(input.quantity) ||
    input.quantity <= 0
  ) {
    errors.quantity = 'Jumlah barang harus berupa angka bulat lebih dari 0.';
  } else if (item && input.type === 'out' && input.quantity > item.stock) {
    errors.quantity = `Jumlah keluar melebihi stok tersedia (${formatNumberID(item.stock)} ${item.unit}).`;
  }

  if (!input.referenceCode.trim()) {
    errors.referenceCode = 'Nomor referensi / surat jalan wajib diisi.';
  }

  if (!input.counterparty.trim()) {
    errors.counterparty =
      input.type === 'in'
        ? 'Nama pemasok / sumber barang wajib diisi.'
        : 'Nama penerima / tujuan pengiriman wajib diisi.';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.date = 'Format tanggal transaksi tidak valid.';
  }

  return errors;
}

export function upsertItem(
  state: WarehouseState,
  input: ItemFormInput,
  editingId?: string,
  nowIso: string = new Date().toISOString(),
):
  | { ok: true; state: WarehouseState; item: WarehouseItem }
  | { ok: false; errors: Record<string, string> } {
  const errors = validateItemInput(input, state.items, editingId);
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const normalizedSku = input.sku.trim().toUpperCase();
  const normalizedName = input.name.trim();
  const normalizedCategory = input.category.trim();
  const normalizedUnit = input.unit.trim();
  const normalizedLocation = input.location.trim();

  if (editingId) {
    const existing = state.items.find((i) => i.id === editingId);
    if (!existing) {
      return { ok: false, errors: { form: 'Barang tidak ditemukan.' } };
    }
    const updatedItem: WarehouseItem = {
      ...existing,
      sku: normalizedSku,
      name: normalizedName,
      category: normalizedCategory,
      unit: normalizedUnit,
      location: normalizedLocation,
      minStock: input.minStock,
      unitPrice: Math.round(input.unitPrice),
      updatedAt: nowIso,
    };

    const nextItems = state.items.map((i) => (i.id === editingId ? updatedItem : i));
    return {
      ok: true,
      item: updatedItem,
      state: {
        ...state,
        items: nextItems,
      },
    };
  }

  const newItem: WarehouseItem = {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sku: normalizedSku,
    name: normalizedName,
    category: normalizedCategory,
    unit: normalizedUnit,
    location: normalizedLocation,
    stock: input.stock,
    minStock: input.minStock,
    unitPrice: Math.round(input.unitPrice),
    updatedAt: nowIso,
  };

  return {
    ok: true,
    item: newItem,
    state: {
      ...state,
      items: [newItem, ...state.items],
    },
  };
}

export function deleteItem(
  state: WarehouseState,
  itemId: string,
): { ok: true; state: WarehouseState } | { ok: false; error: string } {
  const exists = state.items.some((i) => i.id === itemId);
  if (!exists) {
    return { ok: false, error: 'Barang tidak ditemukan.' };
  }

  return {
    ok: true,
    state: {
      ...state,
      items: state.items.filter((i) => i.id !== itemId),
    },
  };
}

export function applyTransaction(
  state: WarehouseState,
  input: TransactionFormInput,
  nowIso: string = new Date().toISOString(),
):
  | { ok: true; state: WarehouseState; transaction: StockTransaction }
  | { ok: false; errors: Record<string, string> } {
  const errors = validateTransactionInput(input, state.items);
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const targetItem = state.items.find((item) => item.id === input.itemId)!;
  const stockBefore = targetItem.stock;
  const stockAfter =
    input.type === 'in' ? stockBefore + input.quantity : stockBefore - input.quantity;

  const transaction: StockTransaction = {
    id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    referenceCode: input.referenceCode.trim().toUpperCase(),
    type: input.type,
    itemId: targetItem.id,
    itemSku: targetItem.sku,
    itemName: targetItem.name,
    unit: targetItem.unit,
    quantity: input.quantity,
    stockBefore,
    stockAfter,
    counterparty: input.counterparty.trim(),
    date: input.date,
    createdAt: nowIso,
    notes: input.notes.trim(),
  };

  const nextItems = state.items.map((item) =>
    item.id === targetItem.id
      ? { ...item, stock: stockAfter, updatedAt: nowIso }
      : item,
  );

  const nextTransactions = [transaction, ...state.transactions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });

  return {
    ok: true,
    transaction,
    state: {
      items: nextItems,
      transactions: nextTransactions,
    },
  };
}

export function revertTransaction(
  state: WarehouseState,
  transactionId: string,
  nowIso: string = new Date().toISOString(),
): { ok: true; state: WarehouseState } | { ok: false; error: string } {
  const targetTx = state.transactions.find((tx) => tx.id === transactionId);
  if (!targetTx) {
    return { ok: false, error: 'Data transaksi tidak ditemukan.' };
  }

  const targetItem = state.items.find((item) => item.id === targetTx.itemId);
  let nextItems = state.items;

  if (targetItem) {
    const revertedStock =
      targetTx.type === 'in'
        ? targetItem.stock - targetTx.quantity
        : targetItem.stock + targetTx.quantity;

    if (revertedStock < 0) {
      return {
        ok: false,
        error: `Transaksi masuk ${targetTx.referenceCode} tidak dapat dibatalkan karena stok ${targetItem.name} saat ini (${formatNumberID(targetItem.stock)} ${targetItem.unit}) lebih kecil dari jumlah yang masuk (${formatNumberID(targetTx.quantity)} ${targetItem.unit}).`,
      };
    }

    nextItems = state.items.map((item) =>
      item.id === targetItem.id
        ? { ...item, stock: revertedStock, updatedAt: nowIso }
        : item,
    );
  }

  return {
    ok: true,
    state: {
      items: nextItems,
      transactions: state.transactions.filter((tx) => tx.id !== transactionId),
    },
  };
}

export function computeDashboardMetrics(
  items: WarehouseItem[],
  transactions: StockTransaction[],
  referenceDate: string = getTodayDateString(),
  periodDays: number = 30,
): DashboardMetrics {
  let totalUnits = 0;
  let totalInventoryValue = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  for (const item of items) {
    totalUnits += item.stock;
    totalInventoryValue += item.stock * item.unitPrice;
    const status = getStockStatus(item.stock, item.minStock);
    if (status === 'habis') {
      outOfStockCount += 1;
    } else if (status === 'menipis') {
      lowStockCount += 1;
    }
  }

  const startDate = shiftDateString(referenceDate, -(periodDays - 1));
  let periodInUnits = 0;
  let periodOutUnits = 0;
  let periodInCount = 0;
  let periodOutCount = 0;
  let todayInUnits = 0;
  let todayOutUnits = 0;

  for (const tx of transactions) {
    if (tx.date >= startDate && tx.date <= referenceDate) {
      if (tx.type === 'in') {
        periodInUnits += tx.quantity;
        periodInCount += 1;
      } else {
        periodOutUnits += tx.quantity;
        periodOutCount += 1;
      }
    }
    if (tx.date === referenceDate) {
      if (tx.type === 'in') {
        todayInUnits += tx.quantity;
      } else {
        todayOutUnits += tx.quantity;
      }
    }
  }

  return {
    totalSku: items.length,
    totalUnits,
    totalInventoryValue,
    lowStockCount,
    outOfStockCount,
    periodInUnits,
    periodOutUnits,
    periodInCount,
    periodOutCount,
    todayInUnits,
    todayOutUnits,
  };
}

export function computeDailyFlow(
  transactions: StockTransaction[],
  days: number = 7,
  referenceDate: string = getTodayDateString(),
): DailyFlowPoint[] {
  const buckets = new Map<string, DailyFlowPoint>();
  const orderedDates: string[] = [];

  for (let i = days - 1; i >= 0; i -= 1) {
    const dateStr = shiftDateString(referenceDate, -i);
    orderedDates.push(dateStr);
    buckets.set(dateStr, {
      date: dateStr,
      label: formatShortDayID(dateStr),
      inUnits: 0,
      outUnits: 0,
      inCount: 0,
      outCount: 0,
    });
  }

  for (const tx of transactions) {
    const bucket = buckets.get(tx.date);
    if (!bucket) continue;
    if (tx.type === 'in') {
      bucket.inUnits += tx.quantity;
      bucket.inCount += 1;
    } else {
      bucket.outUnits += tx.quantity;
      bucket.outCount += 1;
    }
  }

  return orderedDates.map((d) => buckets.get(d)!);
}

export function computeItemRecap(
  items: WarehouseItem[],
  transactions: StockTransaction[],
  dateFrom?: string,
  dateTo?: string,
): ItemRecapRow[] {
  const filteredTx = transactions.filter((tx) => {
    if (dateFrom && tx.date < dateFrom) return false;
    if (dateTo && tx.date > dateTo) return false;
    return true;
  });

  const statsMap = new Map<
    string,
    { totalIn: number; totalOut: number; transactionCount: number }
  >();

  for (const tx of filteredTx) {
    const current = statsMap.get(tx.itemId) ?? {
      totalIn: 0,
      totalOut: 0,
      transactionCount: 0,
    };
    if (tx.type === 'in') {
      current.totalIn += tx.quantity;
    } else {
      current.totalOut += tx.quantity;
    }
    current.transactionCount += 1;
    statsMap.set(tx.itemId, current);
  }

  return items.map((item) => {
    const agg = statsMap.get(item.id) ?? {
      totalIn: 0,
      totalOut: 0,
      transactionCount: 0,
    };
    return {
      itemId: item.id,
      sku: item.sku,
      name: item.name,
      category: item.category,
      unit: item.unit,
      location: item.location,
      currentStock: item.stock,
      minStock: item.minStock,
      status: getStockStatus(item.stock, item.minStock),
      totalIn: agg.totalIn,
      totalOut: agg.totalOut,
      netChange: agg.totalIn - agg.totalOut,
      transactionCount: agg.transactionCount,
      inventoryValue: item.stock * item.unitPrice,
    };
  });
}

export function computeCategorySummary(recapRows: ItemRecapRow[]): CategorySummaryRow[] {
  const map = new Map<string, CategorySummaryRow>();

  for (const row of recapRows) {
    const existing = map.get(row.category) ?? {
      category: row.category,
      skuCount: 0,
      totalUnits: 0,
      totalIn: 0,
      totalOut: 0,
      inventoryValue: 0,
    };
    existing.skuCount += 1;
    existing.totalUnits += row.currentStock;
    existing.totalIn += row.totalIn;
    existing.totalOut += row.totalOut;
    existing.inventoryValue += row.inventoryValue;
    map.set(row.category, existing);
  }

  return Array.from(map.values()).sort((a, b) => b.inventoryValue - a.inventoryValue);
}

export function filterItems(
  items: WarehouseItem[],
  options: {
    search: string;
    category: string;
    status: 'all' | StockStatus;
  },
): WarehouseItem[] {
  const q = options.search.trim().toLowerCase();
  return items.filter((item) => {
    if (options.category !== 'all' && item.category !== options.category) {
      return false;
    }
    if (options.status !== 'all' && getStockStatus(item.stock, item.minStock) !== options.status) {
      return false;
    }
    if (q) {
      const hay = `${item.sku} ${item.name} ${item.category} ${item.location}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function filterTransactions(
  transactions: StockTransaction[],
  options: {
    search: string;
    type: 'all' | TransactionType;
    dateFrom?: string;
    dateTo?: string;
  },
): StockTransaction[] {
  const q = options.search.trim().toLowerCase();
  return transactions.filter((tx) => {
    if (options.type !== 'all' && tx.type !== options.type) return false;
    if (options.dateFrom && tx.date < options.dateFrom) return false;
    if (options.dateTo && tx.date > options.dateTo) return false;
    if (q) {
      const hay =
        `${tx.referenceCode} ${tx.itemSku} ${tx.itemName} ${tx.counterparty} ${tx.notes}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function transactionsToCsv(transactions: StockTransaction[]): string {
  const headers = [
    'Tanggal',
    'No. Referensi',
    'Jenis',
    'SKU',
    'Nama Barang',
    'Jumlah',
    'Satuan',
    'Stok Sebelum',
    'Stok Sesudah',
    'Pemasok / Penerima',
    'Catatan',
  ];
  const rows = transactions.map((tx) => [
    tx.date,
    tx.referenceCode,
    tx.type === 'in' ? 'Barang Masuk' : 'Barang Keluar',
    tx.itemSku,
    tx.itemName,
    tx.type === 'in' ? tx.quantity : -tx.quantity,
    tx.unit,
    tx.stockBefore,
    tx.stockAfter,
    tx.counterparty,
    tx.notes,
  ]);
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export interface MutationReportRow {
  transactionId: string;
  date: string;
  referenceCode: string;
  itemId: string;
  itemSku: string;
  itemName: string;
  unit: string;
  inQuantity: number;
  outQuantity: number;
  stockAfterTransaction: number;
  endingPeriodStock: number;
  counterparty: string;
  notes: string;
}

export interface LowStockAlert {
  item: WarehouseItem;
  severity: 'habis' | 'menipis';
  threshold: number;
  shortage: number;
  suggestedReorderQty: number;
}

export function getEndingStockAtDate(
  item: WarehouseItem,
  allTransactions: StockTransaction[],
  dateTo?: string,
): number {
  if (!dateTo) return item.stock;
  let adjusted = item.stock;
  for (const tx of allTransactions) {
    if (tx.itemId !== item.id) continue;
    if (tx.date > dateTo) {
      // Reverse transactions that happened after the period cutoff
      adjusted = tx.type === 'in' ? adjusted - tx.quantity : adjusted + tx.quantity;
    }
  }
  return Math.max(0, adjusted);
}

export function buildMutationReportRows(
  items: WarehouseItem[],
  allTransactions: StockTransaction[],
  options: {
    dateFrom?: string;
    dateTo?: string;
    type?: 'all' | TransactionType;
  } = {},
): MutationReportRow[] {
  const itemMap = new Map(items.map((item) => [item.id, item]));
  const endingStockCache = new Map<string, number>();

  for (const item of items) {
    endingStockCache.set(item.id, getEndingStockAtDate(item, allTransactions, options.dateTo));
  }

  const filtered = filterTransactions(allTransactions, {
    search: '',
    type: options.type ?? 'all',
    dateFrom: options.dateFrom,
    dateTo: options.dateTo,
  });

  // Sort chronologically descending (newest first) for report clarity
  return filtered.map((tx) => {
    const item = itemMap.get(tx.itemId);
    const endingPeriodStock =
      endingStockCache.get(tx.itemId) ?? tx.stockAfter;
    return {
      transactionId: tx.id,
      date: tx.date,
      referenceCode: tx.referenceCode,
      itemId: tx.itemId,
      itemSku: tx.itemSku,
      itemName: item ? item.name : tx.itemName,
      unit: tx.unit,
      inQuantity: tx.type === 'in' ? tx.quantity : 0,
      outQuantity: tx.type === 'out' ? tx.quantity : 0,
      stockAfterTransaction: tx.stockAfter,
      endingPeriodStock,
      counterparty: tx.counterparty,
      notes: tx.notes,
    };
  });
}

export function getLowStockAlerts(
  items: WarehouseItem[],
  globalThreshold?: number | null,
): LowStockAlert[] {
  const alerts: LowStockAlert[] = [];

  for (const item of items) {
    const threshold =
      typeof globalThreshold === 'number' &&
      Number.isFinite(globalThreshold) &&
      globalThreshold > 0
        ? Math.max(item.minStock, Math.floor(globalThreshold))
        : item.minStock;

    if (item.stock <= 0) {
      alerts.push({
        item,
        severity: 'habis',
        threshold,
        shortage: Math.max(1, threshold),
        suggestedReorderQty: Math.max(threshold * 2, 10),
      });
    } else if (item.stock <= threshold) {
      const shortage = Math.max(1, threshold - item.stock + 1);
      alerts.push({
        item,
        severity: 'menipis',
        threshold,
        shortage,
        suggestedReorderQty: Math.max(threshold * 2 - item.stock, threshold),
      });
    }
  }

  return alerts.sort((a, b) => {
    if (a.severity !== b.severity) {
      return a.severity === 'habis' ? -1 : 1;
    }
    const ratioA = a.threshold > 0 ? a.item.stock / a.threshold : 0;
    const ratioB = b.threshold > 0 ? b.item.stock / b.threshold : 0;
    return ratioA - ratioB;
  });
}

export function itemsToCsv(items: WarehouseItem[]): string {
  const headers = [
    'SKU',
    'Nama Barang',
    'Kategori',
    'Lokasi Rak',
    'Stok Saat Ini',
    'Stok Minimum',
    'Satuan',
    'Status',
    'Harga Satuan (Rp)',
    'Total Nilai (Rp)',
  ];
  const rows = items.map((item) => [
    item.sku,
    item.name,
    item.category,
    item.location,
    item.stock,
    item.minStock,
    item.unit,
    getStockStatusLabel(getStockStatus(item.stock, item.minStock)),
    item.unitPrice,
    item.stock * item.unitPrice,
  ]);
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}
