import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  filterTransactions,
  formatDateID,
  formatNumberID,
  type StockTransaction,
  type TransactionType,
} from '../utils/warehouseLogic';

interface TransactionsViewProps {
  transactions: StockTransaction[];
  onOpenNewTransaction: (type: TransactionType) => void;
  onRequestRevert: (tx: StockTransaction) => void;
  onExportCsv: (rows: StockTransaction[]) => void;
  onExportPdf: (options: { dateFrom?: string; dateTo?: string; type: 'all' | TransactionType }) => void;
  onExportExcel: (options: { dateFrom?: string; dateTo?: string; type: 'all' | TransactionType }) => void;
}

export function TransactionsView({
  transactions,
  onOpenNewTransaction,
  onRequestRevert,
  onExportCsv,
  onExportPdf,
  onExportExcel,
}: TransactionsViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const filtered = useMemo(
    () =>
      filterTransactions(transactions, {
        search,
        type: typeFilter,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      }),
    [transactions, search, typeFilter, dateFrom, dateTo],
  );

  const summary = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    for (const tx of filtered) {
      if (tx.type === 'in') totalIn += tx.quantity;
      else totalOut += tx.quantity;
    }
    return { totalIn, totalOut, net: totalIn - totalOut };
  }, [filtered]);

  const hasActiveFilter =
    typeFilter !== 'all' || search.trim() !== '' || dateFrom !== '' || dateTo !== '';

  const resetFilters = () => {
    setTypeFilter('all');
    setSearch('');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div className="space-y-5">
      {/* Filter & Actions Toolbar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented filter tabs */}
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start"
            role="group"
            aria-label="Filter jenis mutasi"
          >
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'in', label: 'Barang Masuk' },
                { id: 'out', label: 'Barang Keluar' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onExportPdf({
                  dateFrom: dateFrom || undefined,
                  dateTo: dateTo || undefined,
                  type: typeFilter,
                })
              }
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh PDF</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onExportExcel({
                  dateFrom: dateFrom || undefined,
                  dateTo: dateTo || undefined,
                  type: typeFilter,
                })
              }
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh Excel</span>
            </button>
            <button
              type="button"
              onClick={() => onExportCsv(filtered)}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filter</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <label htmlFor="tx-search" className="sr-only">
              Cari transaksi barang
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="tx-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari no. referensi, SKU, nama barang, pemasok, atau tujuan..."
                className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="tx-date-from" className="sr-only">
              Dari tanggal
            </label>
            <input
              id="tx-date-from"
              type="date"
              aria-label="Dari tanggal"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-700 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="tx-date-to" className="sr-only">
              Sampai tanggal
            </label>
            <input
              id="tx-date-to"
              type="date"
              aria-label="Sampai tanggal"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-700 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          </div>
        </div>

        {/* Clean unboxed inline summary strip */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
          <span>
            Menampilkan <strong className="font-mono tabular-nums text-slate-900">{filtered.length}</strong> transaksi
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono tabular-nums text-emerald-700">
            Total Masuk: +{formatNumberID(summary.totalIn)}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono tabular-nums text-rose-700">
            Total Keluar: -{formatNumberID(summary.totalOut)}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono tabular-nums text-slate-800">
            Selisih Bersih: {summary.net >= 0 ? '+' : ''}
            {formatNumberID(summary.net)}
          </span>
        </div>
      </section>

      {/* Ledger Data Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-slate-900">
              {hasActiveFilter
                ? 'Tidak ada transaksi yang sesuai filter'
                : 'Belum ada catatan keluar masuk barang'}
            </p>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              {hasActiveFilter
                ? 'Ubah kata kunci pencarian, jenis mutasi, atau rentang tanggal untuk melihat data lainnya.'
                : 'Catat penerimaan barang masuk atau pengeluaran barang untuk mulai membangun riwayat mutasi.'}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2.5">
              {hasActiveFilter ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  Tampilkan Semua Transaksi
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenNewTransaction('in')}
                    className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap"
                  >
                    Catat Barang Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenNewTransaction('out')}
                    className="px-4 py-2 text-xs font-medium text-white bg-rose-600 rounded-lg hover:bg-rose-700 transition-colors whitespace-nowrap"
                  >
                    Catat Barang Keluar
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-5 whitespace-nowrap">Tanggal</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">No. Referensi</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Jenis</th>
                  <th className="py-2.5 px-4">Barang</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Jumlah</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Perubahan Stok</th>
                  <th className="py-2.5 px-4">Pemasok / Tujuan</th>
                  <th className="py-2.5 px-5 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors align-top">
                    <td className="py-3 px-5 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatDateID(tx.date)}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-800 whitespace-nowrap">
                      {tx.referenceCode}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          tx.type === 'in' ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {tx.type === 'in' ? (
                          <ArrowDownLeft className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{tx.type === 'in' ? 'Masuk' : 'Keluar'}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 min-w-[200px]">
                      <p className="font-medium text-slate-900 leading-snug">{tx.itemName}</p>
                      <p className="text-xs font-mono text-slate-500">{tx.itemSku}</p>
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        tx.type === 'in' ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {tx.type === 'in' ? '+' : '-'}
                      {formatNumberID(tx.quantity)} {tx.unit}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                      {formatNumberID(tx.stockBefore)} →{' '}
                      <span className="font-semibold text-slate-900">
                        {formatNumberID(tx.stockAfter)}
                      </span>
                    </td>
                    <td className="py-3 px-4 min-w-[200px]">
                      <p className="text-slate-800 leading-snug">{tx.counterparty}</p>
                      {tx.notes && (
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{tx.notes}</p>
                      )}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onRequestRevert(tx)}
                        aria-label={`Batalkan transaksi ${tx.referenceCode}`}
                        title="Batalkan transaksi dan kembalikan stok"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Batalkan</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
