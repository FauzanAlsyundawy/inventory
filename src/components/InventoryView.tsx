import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_CATEGORIES,
  filterItems,
  formatCurrencyIDR,
  formatNumberID,
  getStockStatus,
  getStockStatusLabel,
  type StockStatus,
  type TransactionType,
  type WarehouseItem,
} from '../utils/warehouseLogic';

interface InventoryViewProps {
  items: WarehouseItem[];
  onAddItem: () => void;
  onEditItem: (item: WarehouseItem) => void;
  onDeleteItem: (item: WarehouseItem) => void;
  onQuickTransaction: (type: TransactionType, itemId: string) => void;
}

export function InventoryView({
  items,
  onAddItem,
  onEditItem,
  onDeleteItem,
  onQuickTransaction,
}: InventoryViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | StockStatus>('all');

  const categories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    for (const item of items) {
      if (item.category) set.add(item.category);
    }
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(
    () => filterItems(items, { search, category, status: statusFilter }),
    [items, search, category, statusFilter],
  );

  const hasActiveFilter =
    search.trim() !== '' || category !== 'all' || statusFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setStatusFilter('all');
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start"
            role="group"
            aria-label="Filter status stok"
          >
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'aman', label: 'Stok Aman' },
                { id: 'menipis', label: 'Menipis' },
                { id: 'habis', label: 'Habis' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
            <button
              type="button"
              onClick={onAddItem}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Barang</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-8">
            <label htmlFor="inv-search" className="sr-only">
              Cari data barang
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="inv-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode SKU, nama barang, kategori, atau lokasi rak..."
                className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>
          </div>

          <div className="md:col-span-4">
            <label htmlFor="inv-category" className="sr-only">
              Filter kategori barang
            </label>
            <select
              id="inv-category"
              aria-label="Filter kategori barang"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
          <span>
            Menampilkan <strong className="font-mono tabular-nums text-slate-900">{filtered.length}</strong> dari{' '}
            <strong className="font-mono tabular-nums text-slate-900">{items.length}</strong> barang
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono tabular-nums text-slate-700">
            Total Unit:{' '}
            {formatNumberID(filtered.reduce((acc, item) => acc + item.stock, 0))}
          </span>
        </div>
      </section>

      {/* Master Inventory Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-slate-900">
              {hasActiveFilter
                ? 'Tidak ada barang yang sesuai filter'
                : 'Belum ada data barang terdaftar'}
            </p>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              {hasActiveFilter
                ? 'Ubah kata kunci pencarian, kategori, atau status stok untuk menampilkan barang lain.'
                : 'Mulai tambahkan daftar barang ke katalog gudang Anda.'}
            </p>
            <div className="mt-4">
              {hasActiveFilter ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
                >
                  Reset Filter
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onAddItem}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
                >
                  Tambah Barang Pertama
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-5 whitespace-nowrap">Kode SKU</th>
                  <th className="py-2.5 px-4">Barang & Kategori</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Lokasi</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Stok Saat Ini</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Batas Min.</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Nilai Stok</th>
                  <th className="py-2.5 px-5 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((item) => {
                  const status = getStockStatus(item.stock, item.minStock);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-5 text-xs font-mono font-medium text-slate-700 whitespace-nowrap">
                        {item.sku}
                      </td>
                      <td className="py-3 px-4 min-w-[220px]">
                        <p className="font-medium text-slate-900 leading-snug">{item.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{item.category}</p>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                        {item.location}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {formatNumberID(item.stock)} {item.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                        {formatNumberID(item.minStock)} {item.unit}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            status === 'habis'
                              ? 'text-rose-700'
                              : status === 'menipis'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {getStockStatusLabel(status)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {formatCurrencyIDR(item.stock * item.unitPrice)}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onQuickTransaction('in', item.id)}
                            aria-label={`Catat masuk untuk ${item.name}`}
                            title="Catat Barang Masuk"
                            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                          >
                            <ArrowDownLeft className="w-3.5 h-3.5" />
                            <span>Masuk</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onQuickTransaction('out', item.id)}
                            disabled={item.stock <= 0}
                            aria-label={`Catat keluar untuk ${item.name}`}
                            title="Catat Barang Keluar"
                            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-md transition-colors disabled:opacity-35 disabled:hover:bg-transparent"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            <span>Keluar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditItem(item)}
                            aria-label={`Edit barang ${item.name}`}
                            title="Edit Barang"
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteItem(item)}
                            aria-label={`Hapus barang ${item.name}`}
                            title="Hapus Barang"
                            className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
