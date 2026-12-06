import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BarChart3,
  Boxes,
  LayoutDashboard,
  Menu,
  X,
} from 'lucide-react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { InventoryView } from './components/InventoryView';
import { ItemModal } from './components/ItemModal';
import { OverviewView } from './components/OverviewView';
import { ReportsView } from './components/ReportsView';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';
import { createSeedWarehouseState } from './data/seedData';
import {
  exportMutationReportExcel,
  exportMutationReportPDF,
} from './utils/reportExport';
import {
  isValidWarehouseState,
  loadWarehouseState,
  saveWarehouseState,
  triggerFileDownload,
} from './utils/storage';
import {
  applyTransaction,
  buildMutationReportRows,
  computeDailyFlow,
  computeDashboardMetrics,
  computeItemRecap,
  deleteItem,
  getLowStockAlerts,
  getTodayDateString,
  itemsToCsv,
  revertTransaction,
  transactionsToCsv,
  upsertItem,
  type ItemFormInput,
  type StockTransaction,
  type TransactionFormInput,
  type TransactionType,
  type WarehouseItem,
  type WarehouseState,
} from './utils/warehouseLogic';

type ActiveSection = 'overview' | 'transactions' | 'inventory' | 'reports';

interface ToastMessage {
  id: number;
  tone: 'success' | 'error' | 'info';
  text: string;
}

const THRESHOLD_STORAGE_KEY = 'lokagudang_global_min_threshold_v1';

function loadGlobalMinThreshold(): number | null {
  try {
    const raw = window.localStorage.getItem(THRESHOLD_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null;
  } catch {
    return null;
  }
}

const NAV_ITEMS: {
  id: ActiveSection;
  label: string;
  title: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Ringkasan', title: 'Ringkasan Gudang', icon: LayoutDashboard },
  {
    id: 'transactions',
    label: 'Keluar Masuk',
    title: 'Data Keluar Masuk Barang',
    icon: ArrowLeftRight,
  },
  { id: 'inventory', label: 'Data Barang', title: 'Data Master & Stok Barang', icon: Boxes },
  {
    id: 'reports',
    label: 'Laporan & Rekap',
    title: 'Laporan Mutasi & Rekapitulasi',
    icon: BarChart3,
  },
];

export default function App() {
  const [state, setState] = useState<WarehouseState>(() => loadWarehouseState());
  const [activeSection, setActiveSection] = useState<ActiveSection>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Global minimum stock threshold override (null = use each item's own minStock)
  const [globalMinThreshold, setGlobalMinThreshold] = useState<number | null>(() =>
    loadGlobalMinThreshold(),
  );
  const [alertBannerDismissed, setAlertBannerDismissed] = useState(false);

  // Transaction modal state
  const [txModal, setTxModal] = useState<{
    open: boolean;
    type: TransactionType;
    itemId?: string;
    quantity?: number;
  }>({ open: false, type: 'in' });

  // Item modal state
  const [itemModal, setItemModal] = useState<{
    open: boolean;
    editing: WarehouseItem | null;
  }>({ open: false, editing: null });

  // Confirm dialog state
  const [confirmState, setConfirmState] = useState<
    | { kind: 'revert-tx'; tx: StockTransaction }
    | { kind: 'delete-item'; item: WarehouseItem }
    | { kind: 'reset-demo' }
    | null
  >(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    saveWarehouseState(state);
  }, [state]);

  useEffect(() => {
    try {
      if (globalMinThreshold === null) {
        window.localStorage.removeItem(THRESHOLD_STORAGE_KEY);
      } else {
        window.localStorage.setItem(THRESHOLD_STORAGE_KEY, String(globalMinThreshold));
      }
    } catch {
      // ignore storage errors
    }
  }, [globalMinThreshold]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (tone: ToastMessage['tone'], text: string) => {
    setToast({ id: Date.now(), tone, text });
  };

  const today = getTodayDateString();

  const metrics = useMemo(
    () => computeDashboardMetrics(state.items, state.transactions, today, 30),
    [state.items, state.transactions, today],
  );

  const dailyFlow = useMemo(
    () => computeDailyFlow(state.transactions, 7, today),
    [state.transactions, today],
  );

  const lowStockAlerts = useMemo(
    () => getLowStockAlerts(state.items, globalMinThreshold),
    [state.items, globalMinThreshold],
  );

  // Re-open alert banner automatically whenever a new item drops below minimum
  const alertCount = lowStockAlerts.length;
  useEffect(() => {
    if (alertCount > 0 && alertBannerDismissed) {
      // Keep user's explicit dismissal during session unless threshold changes
    }
  }, [alertCount, alertBannerDismissed]);

  const handleGlobalMinThresholdChange = (next: number | null) => {
    setGlobalMinThreshold(next);
    setAlertBannerDismissed(false);
  };

  const handleOpenTransactionModal = (
    type: TransactionType,
    itemId?: string,
    quantity?: number,
  ) => {
    setTxModal({ open: true, type, itemId, quantity });
  };

  const handleSubmitTransaction = (input: TransactionFormInput) => {
    const res = applyTransaction(state, input);
    if (!res.ok) {
      return { ok: false as const, errors: res.errors };
    }
    setState(res.state);
    if (input.type === 'out') {
      // If outgoing caused a low-stock situation, make sure dashboard alert banner is visible
      setAlertBannerDismissed(false);
    }
    showToast(
      'success',
      `${input.type === 'in' ? 'Barang masuk' : 'Barang keluar'} ${res.transaction.itemName} (${res.transaction.quantity} ${res.transaction.unit}) berhasil dicatat.`,
    );
    return { ok: true as const };
  };

  const handleSubmitItem = (input: ItemFormInput, editingId?: string) => {
    const res = upsertItem(state, input, editingId);
    if (!res.ok) {
      return { ok: false as const, errors: res.errors };
    }
    setState(res.state);
    showToast(
      'success',
      editingId
        ? `Data barang "${res.item.name}" berhasil diperbarui.`
        : `Barang baru "${res.item.name}" berhasil ditambahkan.`,
    );
    return { ok: true as const };
  };

  const handleConfirmAction = () => {
    if (!confirmState) return;

    if (confirmState.kind === 'revert-tx') {
      const res = revertTransaction(state, confirmState.tx.id);
      if (res.ok) {
        setState(res.state);
        showToast(
          'info',
          `Transaksi ${confirmState.tx.referenceCode} dibatalkan dan stok diperbarui.`,
        );
      } else {
        showToast('error', res.error);
      }
    } else if (confirmState.kind === 'delete-item') {
      const res = deleteItem(state, confirmState.item.id);
      if (res.ok) {
        setState(res.state);
        showToast('info', `Barang "${confirmState.item.name}" dihapus dari katalog.`);
      } else {
        showToast('error', res.error);
      }
    } else if (confirmState.kind === 'reset-demo') {
      setState(createSeedWarehouseState());
      setGlobalMinThreshold(null);
      setAlertBannerDismissed(false);
      showToast('info', 'Data gudang telah dikembalikan ke data contoh awal.');
    }

    setConfirmState(null);
  };

  const handleExportPdf = (options: {
    dateFrom?: string;
    dateTo?: string;
    type?: 'all' | TransactionType;
  }) => {
    try {
      const rows = buildMutationReportRows(state.items, state.transactions, options);
      const recapRows = computeItemRecap(
        state.items,
        state.transactions,
        options.dateFrom,
        options.dateTo,
      );
      const filename = exportMutationReportPDF({
        rows,
        recapRows,
        dateFrom: options.dateFrom,
        dateTo: options.dateTo,
      });
      showToast('success', `Laporan PDF (${filename}) berhasil diunduh.`);
    } catch {
      showToast('error', 'Gagal membuat file PDF laporan mutasi.');
    }
  };

  const handleExportExcel = (options: {
    dateFrom?: string;
    dateTo?: string;
    type?: 'all' | TransactionType;
  }) => {
    try {
      const rows = buildMutationReportRows(state.items, state.transactions, options);
      const recapRows = computeItemRecap(
        state.items,
        state.transactions,
        options.dateFrom,
        options.dateTo,
      );
      const filename = exportMutationReportExcel({
        rows,
        recapRows,
        dateFrom: options.dateFrom,
        dateTo: options.dateTo,
      });
      showToast('success', `Laporan Excel (${filename}) berhasil diunduh.`);
    } catch {
      showToast('error', 'Gagal membuat file Excel laporan mutasi.');
    }
  };

  const handleExportTransactionsCsv = (rows: StockTransaction[]) => {
    const csv = transactionsToCsv(rows);
    triggerFileDownload(
      csv,
      `mutasi-barang-${today}.csv`,
      'text/csv;charset=utf-8;',
    );
    showToast('success', `File CSV (${rows.length} transaksi) berhasil diunduh.`);
  };

  const handleExportItemsCsv = () => {
    const csv = itemsToCsv(state.items);
    triggerFileDownload(
      csv,
      `stok-barang-${today}.csv`,
      'text/csv;charset=utf-8;',
    );
    showToast('success', `Data stok barang (${state.items.length} SKU) berhasil diekspor.`);
  };

  const handleExportBackupJson = () => {
    triggerFileDownload(
      JSON.stringify(state, null, 2),
      `cadangan-lokagudang-${today}.json`,
      'application/json',
    );
    showToast('success', 'Cadangan data JSON berhasil diunduh.');
  };

  const handleImportBackupJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result ?? ''));
        if (!isValidWarehouseState(parsed)) {
          showToast('error', 'Format file JSON tidak sesuai dengan struktur LokaGudang.');
          return;
        }
        setState(parsed);
        setAlertBannerDismissed(false);
        showToast(
          'success',
          `Berhasil mengimpor ${parsed.items.length} barang dan ${parsed.transactions.length} transaksi.`,
        );
      } catch {
        showToast('error', 'Gagal membaca file JSON. Pastikan file tidak rusak.');
      }
    };
    reader.readAsText(file);
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];

  const handleSelectNav = (id: ActiveSection) => {
    setActiveSection(id);
    setMobileNavOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
          LokaGudang
        </span>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Tutup menu navigasi"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Navigasi Utama" className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'overview' && lowStockAlerts.length > 0 && (
                <span
                  className={`text-xs font-mono tabular-nums font-semibold ${
                    isActive ? 'text-amber-300' : 'text-amber-700'
                  }`}
                  title={`${lowStockAlerts.length} barang di bawah batas minimum`}
                >
                  {lowStockAlerts.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
        <p className="font-medium text-slate-700">Gudang Pusat</p>
        <p className="font-mono tabular-nums">
          {state.items.length} SKU · {state.transactions.length} Mutasi
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[82vw] bg-white border-r border-slate-200 h-full z-10 flex flex-col shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Bar (Strict 1-row SaaS contract: Breadcrumb left, 2 primary actions right) */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 whitespace-nowrap shrink-0">
                LokaGudang
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate">
                <span className="sm:hidden">{currentNav.label}</span>
                <span className="hidden sm:inline">{currentNav.title}</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenTransactionModal('in')}
              aria-label="Catat Masuk"
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowDownLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Masuk</span>
              <span className="hidden sm:inline">Catat Masuk</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenTransactionModal('out')}
              aria-label="Catat Keluar"
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Keluar</span>
              <span className="hidden sm:inline">Catat Keluar</span>
            </button>
          </div>
        </header>

        {/* Non-blocking Toast Banner */}
        {toast && (
          <div className="px-4 sm:px-6 pt-4">
            <div
              role="status"
              aria-live="polite"
              className={`max-w-[1360px] mx-auto px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-3 ${
                toast.tone === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : toast.tone === 'error'
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : 'bg-slate-100 border-slate-200 text-slate-800'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Tutup notifikasi"
                className="p-1 rounded hover:bg-black/5 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Active View Viewport */}
        <main className="flex-1 p-4 sm:p-6">
          <div className="max-w-[1360px] mx-auto">
            {activeSection === 'overview' && (
              <OverviewView
                metrics={metrics}
                dailyFlow={dailyFlow}
                lowStockAlerts={lowStockAlerts}
                globalMinThreshold={globalMinThreshold}
                onChangeGlobalMinThreshold={handleGlobalMinThresholdChange}
                alertBannerDismissed={alertBannerDismissed}
                onDismissAlertBanner={() => setAlertBannerDismissed(true)}
                recentTransactions={state.transactions}
                onQuickRestock={(itemId, suggestedQty) =>
                  handleOpenTransactionModal('in', itemId, suggestedQty)
                }
                onNavigateLedger={() => setActiveSection('transactions')}
                onNavigateInventory={() => setActiveSection('inventory')}
                onNavigateReports={() => setActiveSection('reports')}
              />
            )}

            {activeSection === 'transactions' && (
              <TransactionsView
                transactions={state.transactions}
                onOpenNewTransaction={(type) => handleOpenTransactionModal(type)}
                onRequestRevert={(tx) => setConfirmState({ kind: 'revert-tx', tx })}
                onExportCsv={handleExportTransactionsCsv}
                onExportPdf={handleExportPdf}
                onExportExcel={handleExportExcel}
              />
            )}

            {activeSection === 'inventory' && (
              <InventoryView
                items={state.items}
                onAddItem={() => setItemModal({ open: true, editing: null })}
                onEditItem={(item) => setItemModal({ open: true, editing: item })}
                onDeleteItem={(item) => setConfirmState({ kind: 'delete-item', item })}
                onQuickTransaction={(type, itemId) =>
                  handleOpenTransactionModal(type, itemId)
                }
              />
            )}

            {activeSection === 'reports' && (
              <ReportsView
                items={state.items}
                transactions={state.transactions}
                onExportPdf={handleExportPdf}
                onExportExcel={handleExportExcel}
                onExportItemsCsv={handleExportItemsCsv}
                onExportBackupJson={handleExportBackupJson}
                onImportBackupJson={handleImportBackupJson}
                onRequestResetDemo={() => setConfirmState({ kind: 'reset-demo' })}
              />
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <TransactionModal
        open={txModal.open}
        initialType={txModal.type}
        initialItemId={txModal.itemId}
        initialQuantity={txModal.quantity}
        items={state.items}
        existingTransactions={state.transactions}
        onClose={() => setTxModal((prev) => ({ ...prev, open: false }))}
        onSubmit={handleSubmitTransaction}
      />

      <ItemModal
        open={itemModal.open}
        editingItem={itemModal.editing}
        onClose={() => setItemModal({ open: false, editing: null })}
        onSubmit={handleSubmitItem}
      />

      <ConfirmDialog
        open={confirmState !== null}
        title={
          confirmState?.kind === 'revert-tx'
            ? 'Batalkan Transaksi Mutasi?'
            : confirmState?.kind === 'delete-item'
              ? 'Hapus Barang dari Katalog?'
              : 'Reset ke Data Contoh?'
        }
        description={
          confirmState?.kind === 'revert-tx'
            ? `Transaksi ${confirmState.tx.referenceCode} (${confirmState.tx.type === 'in' ? '+' : '-'}${confirmState.tx.quantity} ${confirmState.tx.unit} ${confirmState.tx.itemName}) akan dihapus dan stok barang akan dikembalikan secara otomatis.`
            : confirmState?.kind === 'delete-item'
              ? `Barang "${confirmState.item.name}" (${confirmState.item.sku}) akan dihapus dari katalog stok. Riwayat mutasi sebelumnya tetap tersimpan.`
              : 'Seluruh perubahan stok dan transaksi saat ini akan diganti kembali dengan data contoh gudang awal.'
        }
        confirmLabel={
          confirmState?.kind === 'revert-tx'
            ? 'Ya, Batalkan Transaksi'
            : confirmState?.kind === 'delete-item'
              ? 'Ya, Hapus Barang'
              : 'Ya, Reset Data'
        }
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
