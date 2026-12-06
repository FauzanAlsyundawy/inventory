import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import {
  formatNumberID,
  generateReferenceCode,
  getTodayDateString,
  type StockTransaction,
  type TransactionFormInput,
  type TransactionType,
  type WarehouseItem,
} from '../utils/warehouseLogic';

interface TransactionModalProps {
  open: boolean;
  initialType: TransactionType;
  initialItemId?: string;
  initialQuantity?: number;
  items: WarehouseItem[];
  existingTransactions: StockTransaction[];
  onClose: () => void;
  onSubmit: (
    input: TransactionFormInput,
  ) => { ok: true } | { ok: false; errors: Record<string, string> };
}

export function TransactionModal({
  open,
  initialType,
  initialItemId,
  initialQuantity,
  items,
  existingTransactions,
  onClose,
  onSubmit,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [itemId, setItemId] = useState<string>('');
  const [quantityStr, setQuantityStr] = useState<string>('');
  const [date, setDate] = useState<string>(getTodayDateString());
  const [referenceCode, setReferenceCode] = useState<string>('');
  const [refEditedManually, setRefEditedManually] = useState(false);
  const [counterparty, setCounterparty] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    const today = getTodayDateString();
    const defaultItem =
      (initialItemId && items.some((i) => i.id === initialItemId)
        ? initialItemId
        : items[0]?.id) ?? '';
    setType(initialType);
    setItemId(defaultItem);
    setQuantityStr(
      initialQuantity && initialQuantity > 0 ? String(initialQuantity) : '',
    );
    setDate(today);
    setReferenceCode(generateReferenceCode(initialType, today, existingTransactions));
    setRefEditedManually(false);
    setCounterparty('');
    setNotes('');
    setErrors({});
  }, [open, initialType, initialItemId, initialQuantity, items, existingTransactions]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const selectedItem = items.find((i) => i.id === itemId);
  const parsedQty = Number(quantityStr);
  const hasValidQty =
    quantityStr.trim() !== '' &&
    Number.isFinite(parsedQty) &&
    Number.isInteger(parsedQty) &&
    parsedQty > 0;

  const projectedStock = selectedItem
    ? hasValidQty
      ? type === 'in'
        ? selectedItem.stock + parsedQty
        : selectedItem.stock - parsedQty
      : selectedItem.stock
    : null;

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    if (!refEditedManually) {
      setReferenceCode(generateReferenceCode(nextType, date, existingTransactions));
    }
    setErrors((prev) => {
      const next = { ...prev };
      delete next.quantity;
      delete next.counterparty;
      return next;
    });
  };

  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    if (!refEditedManually && /^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
      setReferenceCode(generateReferenceCode(type, nextDate, existingTransactions));
    }
  };

  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    const result = onSubmit({
      type,
      itemId,
      quantity: quantityStr.trim() === '' ? NaN : Number(quantityStr),
      referenceCode,
      counterparty,
      date,
      notes,
    });

    if (result.ok) {
      onClose();
    } else {
      setErrors(result.errors);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-lg overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="tx-modal-title" className="text-base font-semibold text-slate-900">
              {type === 'in' ? 'Catat Barang Masuk' : 'Catat Barang Keluar'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stok gudang akan diperbarui otomatis setelah transaksi disimpan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir transaksi"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} noValidate className="p-6 space-y-4">
          {/* Segmented mode selector */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg" role="group" aria-label="Jenis Transaksi">
            <button
              type="button"
              onClick={() => handleTypeSwitch('in')}
              className={`flex items-center justify-center gap-2 py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                type === 'in'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4 shrink-0" />
              <span>Barang Masuk</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('out')}
              className={`flex items-center justify-center gap-2 py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                type === 'out'
                  ? 'bg-white text-rose-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="w-4 h-4 shrink-0" />
              <span>Barang Keluar</span>
            </button>
          </div>

          {items.length === 0 ? (
            <div className="p-4 rounded-lg border border-amber-200 bg-amber-50 text-sm text-amber-800">
              Belum ada data barang di gudang. Tambahkan barang terlebih dahulu melalui menu Data Barang.
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="tx-item" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Pilih Barang
                </label>
                <select
                  id="tx-item"
                  value={itemId}
                  onChange={(e) => {
                    setItemId(e.target.value);
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.itemId;
                      delete next.quantity;
                      return next;
                    });
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                >
                  <option value="">-- Pilih barang --</option>
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.sku} — {item.name} (Stok: {formatNumberID(item.stock)} {item.unit})
                    </option>
                  ))}
                </select>
                {errors.itemId && (
                  <p className="mt-1 text-xs text-rose-600" role="alert">
                    {errors.itemId}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tx-qty" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Jumlah {selectedItem ? `(${selectedItem.unit})` : ''}
                  </label>
                  <input
                    id="tx-qty"
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    placeholder="Contoh: 25"
                    value={quantityStr}
                    onChange={(e) => {
                      setQuantityStr(e.target.value);
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.quantity;
                        return next;
                      });
                    }}
                    className={`w-full rounded-lg border px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 ${
                      errors.quantity
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                        : 'border-slate-300 focus:border-slate-900 focus:ring-slate-900/10'
                    }`}
                  />
                  {errors.quantity && (
                    <p className="mt-1 text-xs text-rose-600" role="alert">
                      {errors.quantity}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="tx-date" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Tanggal Transaksi
                  </label>
                  <input
                    id="tx-date"
                    type="date"
                    value={date}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                  {errors.date && (
                    <p className="mt-1 text-xs text-rose-600" role="alert">
                      {errors.date}
                    </p>
                  )}
                </div>
              </div>

              {selectedItem && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <span className="text-slate-600">
                    Lokasi {selectedItem.location} · Stok saat ini:{' '}
                    <strong className="font-mono tabular-nums text-slate-900">
                      {formatNumberID(selectedItem.stock)} {selectedItem.unit}
                    </strong>
                  </span>
                  {projectedStock !== null && hasValidQty && (
                    <span
                      className={`font-mono tabular-nums font-medium ${
                        projectedStock < 0
                          ? 'text-rose-600'
                          : type === 'in'
                            ? 'text-emerald-700'
                            : 'text-slate-900'
                      }`}
                    >
                      Proyeksi akhir: {formatNumberID(projectedStock)} {selectedItem.unit}
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tx-ref" className="block text-sm font-medium text-slate-700 mb-1.5">
                    No. Referensi / Surat Jalan
                  </label>
                  <input
                    id="tx-ref"
                    type="text"
                    value={referenceCode}
                    onChange={(e) => {
                      setReferenceCode(e.target.value);
                      setRefEditedManually(true);
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.referenceCode;
                        return next;
                      });
                    }}
                    placeholder="MSK-20261205-001"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                  {errors.referenceCode && (
                    <p className="mt-1 text-xs text-rose-600" role="alert">
                      {errors.referenceCode}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="tx-counterparty" className="block text-sm font-medium text-slate-700 mb-1.5">
                    {type === 'in' ? 'Pemasok / Sumber Barang' : 'Penerima / Tujuan'}
                  </label>
                  <input
                    id="tx-counterparty"
                    type="text"
                    value={counterparty}
                    onChange={(e) => {
                      setCounterparty(e.target.value);
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.counterparty;
                        return next;
                      });
                    }}
                    placeholder={
                      type === 'in' ? 'Contoh: PT Mitra Logistik' : 'Contoh: Cabang Surabaya'
                    }
                    className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                      errors.counterparty
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                        : 'border-slate-300 focus:border-slate-900 focus:ring-slate-900/10'
                    }`}
                  />
                  {errors.counterparty && (
                    <p className="mt-1 text-xs text-rose-600" role="alert">
                      {errors.counterparty}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="tx-notes" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Catatan <span className="font-normal text-slate-400">(opsional)</span>
                </label>
                <textarea
                  id="tx-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Keterangan tambahan, nomor PO, atau kondisi barang..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 resize-none"
                />
              </div>
            </>
          )}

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
              disabled={items.length === 0}
              className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 ${
                type === 'in'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {type === 'in' ? 'Simpan Barang Masuk' : 'Simpan Barang Keluar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
