import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_UNITS,
  type ItemFormInput,
  type WarehouseItem,
} from '../utils/warehouseLogic';

interface ItemModalProps {
  open: boolean;
  editingItem: WarehouseItem | null;
  onClose: () => void;
  onSubmit: (
    input: ItemFormInput,
    editingId?: string,
  ) => { ok: true } | { ok: false; errors: Record<string, string> };
}

export function ItemModal({ open, editingItem, onClose, onSubmit }: ItemModalProps) {
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(DEFAULT_CATEGORIES[0]);
  const [unit, setUnit] = useState<string>(DEFAULT_UNITS[0]);
  const [location, setLocation] = useState('');
  const [stockStr, setStockStr] = useState('0');
  const [minStockStr, setMinStockStr] = useState('10');
  const [unitPriceStr, setUnitPriceStr] = useState('0');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setSku(editingItem.sku);
      setName(editingItem.name);
      setCategory(editingItem.category);
      setUnit(editingItem.unit);
      setLocation(editingItem.location);
      setStockStr(String(editingItem.stock));
      setMinStockStr(String(editingItem.minStock));
      setUnitPriceStr(String(editingItem.unitPrice));
    } else {
      setSku('');
      setName('');
      setCategory(DEFAULT_CATEGORIES[0]);
      setUnit(DEFAULT_UNITS[0]);
      setLocation('');
      setStockStr('0');
      setMinStockStr('10');
      setUnitPriceStr('0');
    }
    setErrors({});
  }, [open, editingItem]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const res = onSubmit(
      {
        sku,
        name,
        category,
        unit,
        location,
        stock: stockStr.trim() === '' ? NaN : Number(stockStr),
        minStock: minStockStr.trim() === '' ? NaN : Number(minStockStr),
        unitPrice: unitPriceStr.trim() === '' ? 0 : Number(unitPriceStr),
      },
      editingItem?.id,
    );

    if (res.ok) {
      onClose();
    } else {
      setErrors(res.errors);
    }
  };

  const clearFieldError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-lg overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="item-modal-title" className="text-base font-semibold text-slate-900">
              {editingItem ? 'Edit Data Barang' : 'Tambah Barang Baru'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {editingItem
                ? 'Perbarui identitas barang, lokasi rak, atau batas stok minimum.'
                : 'Daftarkan barang ke katalog gudang untuk mulai mencatat mutasi.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir barang"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="item-sku" className="block text-sm font-medium text-slate-700 mb-1.5">
                Kode SKU
              </label>
              <input
                id="item-sku"
                type="text"
                value={sku}
                onChange={(e) => {
                  setSku(e.target.value);
                  clearFieldError('sku');
                }}
                placeholder="Contoh: BRG-101"
                className={`w-full rounded-lg border px-3 py-2 text-sm font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 ${
                  errors.sku
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-300 focus:border-slate-900 focus:ring-slate-900/10'
                }`}
              />
              {errors.sku && (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {errors.sku}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="item-location" className="block text-sm font-medium text-slate-700 mb-1.5">
                Lokasi Rak / Zona
              </label>
              <input
                id="item-location"
                type="text"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  clearFieldError('location');
                }}
                placeholder="Contoh: Rak A-02"
                className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  errors.location
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-300 focus:border-slate-900 focus:ring-slate-900/10'
                }`}
              />
              {errors.location && (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {errors.location}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="item-name" className="block text-sm font-medium text-slate-700 mb-1.5">
              Nama Barang
            </label>
            <input
              id="item-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearFieldError('name');
              }}
              placeholder="Contoh: Kertas HVS A4 80gr"
              className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                errors.name
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                  : 'border-slate-300 focus:border-slate-900 focus:ring-slate-900/10'
              }`}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-600" role="alert">
                {errors.name}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="item-category" className="block text-sm font-medium text-slate-700 mb-1.5">
                Kategori
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  clearFieldError('category');
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                {DEFAULT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {errors.category}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="item-unit" className="block text-sm font-medium text-slate-700 mb-1.5">
                Satuan
              </label>
              <select
                id="item-unit"
                value={unit}
                onChange={(e) => {
                  setUnit(e.target.value);
                  clearFieldError('unit');
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                {DEFAULT_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
              {errors.unit && (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {errors.unit}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="item-stock" className="block text-sm font-medium text-slate-700 mb-1.5">
                {editingItem ? 'Stok Saat Ini' : 'Stok Awal'}
              </label>
              <input
                id="item-stock"
                type="number"
                min={0}
                step={1}
                disabled={Boolean(editingItem)}
                value={stockStr}
                onChange={(e) => {
                  setStockStr(e.target.value);
                  clearFieldError('stock');
                }}
                className={`w-full rounded-lg border px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 ${
                  editingItem
                    ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
                    : errors.stock
                      ? 'border-rose-400 text-slate-900 focus:border-rose-500 focus:ring-rose-500/15'
                      : 'border-slate-300 text-slate-900 focus:border-slate-900 focus:ring-slate-900/10'
                }`}
              />
              {editingItem ? (
                <p className="mt-1 text-[11px] text-slate-500">
                  Ubah stok melalui Catat Masuk/Keluar.
                </p>
              ) : errors.stock ? (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {errors.stock}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="item-min-stock" className="block text-sm font-medium text-slate-700 mb-1.5">
                Batas Minimum
              </label>
              <input
                id="item-min-stock"
                type="number"
                min={0}
                step={1}
                value={minStockStr}
                onChange={(e) => {
                  setMinStockStr(e.target.value);
                  clearFieldError('minStock');
                }}
                className={`w-full rounded-lg border px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 ${
                  errors.minStock
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-300 focus:border-slate-900 focus:ring-slate-900/10'
                }`}
              />
              {errors.minStock && (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {errors.minStock}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="item-price" className="block text-sm font-medium text-slate-700 mb-1.5">
                Harga Satuan (Rp)
              </label>
              <input
                id="item-price"
                type="number"
                min={0}
                step={500}
                value={unitPriceStr}
                onChange={(e) => {
                  setUnitPriceStr(e.target.value);
                  clearFieldError('unitPrice');
                }}
                className={`w-full rounded-lg border px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 ${
                  errors.unitPrice
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-300 focus:border-slate-900 focus:ring-slate-900/10'
                }`}
              />
              {errors.unitPrice && (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {errors.unitPrice}
                </p>
              )}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {editingItem ? 'Simpan Perubahan' : 'Simpan Barang'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
