import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  Upload,
} from 'lucide-react';
import {
  buildMutationReportRows,
  computeCategorySummary,
  computeItemRecap,
  formatCurrencyIDR,
  formatDateID,
  formatNumberID,
  getStockStatusLabel,
  getTodayDateString,
  shiftDateString,
  type StockTransaction,
  type WarehouseItem,
} from '../utils/warehouseLogic';

interface ReportsViewProps {
  items: WarehouseItem[];
  transactions: StockTransaction[];
  onExportPdf: (options: { dateFrom?: string; dateTo?: string }) => void;
  onExportExcel: (options: { dateFrom?: string; dateTo?: string }) => void;
  onExportItemsCsv: () => void;
  onExportBackupJson: () => void;
  onImportBackupJson: (file: File) => void;
  onRequestResetDemo: () => void;
}

type PresetPeriod = '7d' | '30d' | 'all' | 'custom';

export function ReportsView({
  items,
  transactions,
  onExportPdf,
  onExportExcel,
  onExportItemsCsv,
  onExportBackupJson,
  onImportBackupJson,
  onRequestResetDemo,
}: ReportsViewProps) {
  const today = getTodayDateString();
  const [preset, setPreset] = useState<PresetPeriod>('30d');
  const [dateFrom, setDateFrom] = useState<string>(shiftDateString(today, -29));
  const [dateTo, setDateTo] = useState<string>(today);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const applyPreset = (next: PresetPeriod) => {
    setPreset(next);
    if (next === '7d') {
      setDateFrom(shiftDateString(today, -6));
      setDateTo(today);
    } else if (next === '30d') {
      setDateFrom(shiftDateString(today, -29));
      setDateTo(today);
    } else if (next === 'all') {
      setDateFrom('');
      setDateTo('');
    }
  };

  const reportRows = useMemo(
    () =>
      buildMutationReportRows(items, transactions, {
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      }),
    [items, transactions, dateFrom, dateTo],
  );

  const recapRows = useMemo(
    () =>
      computeItemRecap(
        items,
        transactions,
        dateFrom || undefined,
        dateTo || undefined,
      ),
    [items, transactions, dateFrom, dateTo],
  );

  const categorySummary = useMemo(
    () => computeCategorySummary(recapRows),
    [recapRows],
  );

  const totals = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    for (const row of reportRows) {
      totalIn += row.inQuantity;
      totalOut += row.outQuantity;
    }
    return {
      totalIn,
      totalOut,
      net: totalIn - totalOut,
    };
  }, [reportRows]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImportBackupJson(file);
    }
    event.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Period Selector & Primary Export Toolbar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="min-w-0 max-w-xl">
            <h2 className="text-base font-semibold text-slate-900">
              Laporan Mutasi &amp; Ekspor Data
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Unduh laporan mutasi lengkap (tanggal, nama barang, jumlah masuk, jumlah keluar, dan sisa stok akhir periode) dalam format PDF atau Excel.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                onExportPdf({
                  dateFrom: dateFrom || undefined,
                  dateTo: dateTo || undefined,
                })
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Unduh Laporan PDF</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onExportExcel({
                  dateFrom: dateFrom || undefined,
                  dateTo: dateTo || undefined,
                })
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              <span>Unduh Laporan Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={onExportItemsCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Stok CSV</span>
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
              role="group"
              aria-label="Pilih rentang periode laporan"
            >
              {(
                [
                  { id: '7d', label: '7 Hari' },
                  { id: '30d', label: '30 Hari' },
                  { id: 'all', label: 'Semua Waktu' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => applyPreset(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    preset === item.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="report-from" className="text-xs text-slate-500">
                Dari
              </label>
              <input
                id="report-from"
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setPreset('custom');
                  setDateFrom(e.target.value);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-800 focus:border-slate-900 focus:outline-none"
              />
              <label htmlFor="report-to" className="text-xs text-slate-500">
                s.d.
              </label>
              <input
                id="report-to"
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setPreset('custom');
                  setDateTo(e.target.value);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-800 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportBackupJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Cadangkan JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Impor JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Pilih file cadangan JSON"
            />
            <button
              type="button"
              onClick={onRequestResetDemo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-rose-700 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Data Contoh</span>
            </button>
          </div>
        </div>
      </section>

      {/* Detailed Mutation Report Preview Table (Matches PDF & Excel Columns) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Pratinjau Laporan Mutasi Barang
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {reportRows.length} transaksi · Total Masuk{' '}
              <span className="font-mono tabular-nums text-emerald-700 font-medium">
                +{formatNumberID(totals.totalIn)}
              </span>{' '}
              · Total Keluar{' '}
              <span className="font-mono tabular-nums text-rose-700 font-medium">
                -{formatNumberID(totals.totalOut)}
              </span>{' '}
              · Selisih Bersih{' '}
              <span className="font-mono tabular-nums text-slate-900 font-medium">
                {totals.net >= 0 ? '+' : ''}
                {formatNumberID(totals.net)}
              </span>
            </p>
          </div>
        </div>

        {reportRows.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-900">
              Tidak ada transaksi pada periode ini
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Pilih rentang tanggal yang lebih luas atau klik Semua Waktu untuk melihat seluruh mutasi.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-5 whitespace-nowrap">Tanggal</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">No. Referensi</th>
                  <th className="py-2.5 px-4">Nama Barang</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Jumlah Masuk</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Jumlah Keluar</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Sisa Stok Akhir Periode</th>
                  <th className="py-2.5 px-5">Pemasok / Tujuan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {reportRows.map((row) => (
                  <tr key={row.transactionId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-5 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatDateID(row.date)}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-700 whitespace-nowrap">
                      {row.referenceCode}
                    </td>
                    <td className="py-3 px-4 min-w-[200px]">
                      <p className="font-medium text-slate-900 leading-snug">{row.itemName}</p>
                      <p className="text-xs font-mono text-slate-500">{row.itemSku}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {row.inQuantity > 0 ? (
                        <span className="font-semibold text-emerald-700">
                          +{formatNumberID(row.inQuantity)} {row.unit}
                        </span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {row.outQuantity > 0 ? (
                        <span className="font-semibold text-rose-700">
                          -{formatNumberID(row.outQuantity)} {row.unit}
                        </span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {formatNumberID(row.endingPeriodStock)} {row.unit}
                    </td>
                    <td className="py-3 px-5 text-slate-600 max-w-[220px] truncate">
                      {row.counterparty}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-900">
                  <td colSpan={3} className="py-3 px-5">
                    Total Mutasi Periode
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                    +{formatNumberID(totals.totalIn)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-700 whitespace-nowrap">
                    -{formatNumberID(totals.totalOut)}
                  </td>
                  <td colSpan={2} className="py-3 px-5 text-right font-mono tabular-nums text-slate-700">
                    Selisih: {totals.net >= 0 ? '+' : ''}
                    {formatNumberID(totals.net)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      {/* Category Summary Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            Ringkasan Stok per Kategori
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Distribusi jumlah barang, arus mutasi, dan estimasi nilai persediaan tiap kategori
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-5">Kategori</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Jumlah SKU</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Masuk Periode</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Keluar Periode</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Total Stok Saat Ini</th>
                <th className="py-2.5 px-5 text-right whitespace-nowrap">Nilai Persediaan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {categorySummary.map((cat) => (
                <tr key={cat.category} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-5 font-medium text-slate-900">{cat.category}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {formatNumberID(cat.skuCount)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                    +{formatNumberID(cat.totalIn)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-700">
                    -{formatNumberID(cat.totalOut)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {formatNumberID(cat.totalUnits)}
                  </td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {formatCurrencyIDR(cat.inventoryValue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Per-Item Recap Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            Rekapitulasi Mutasi per Barang
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Akumulasi masuk, keluar, dan sisa stok akhir untuk setiap SKU di gudang
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-5 whitespace-nowrap">SKU</th>
                <th className="py-2.5 px-4">Nama Barang</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Total Masuk</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Total Keluar</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Selisih Bersih</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Sisa Stok</th>
                <th className="py-2.5 px-5 whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {recapRows.map((row) => (
                <tr key={row.itemId} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-5 text-xs font-mono text-slate-700 whitespace-nowrap">
                    {row.sku}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-slate-900">{row.name}</p>
                    <p className="text-xs text-slate-500">{row.category}</p>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                    +{formatNumberID(row.totalIn)} {row.unit}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-700 whitespace-nowrap">
                    -{formatNumberID(row.totalOut)} {row.unit}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {row.netChange >= 0 ? '+' : ''}
                    {formatNumberID(row.netChange)} {row.unit}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                    {formatNumberID(row.currentStock)} {row.unit}
                  </td>
                  <td className="py-3 px-5 whitespace-nowrap">
                    <span
                      className={`text-xs font-semibold ${
                        row.status === 'habis'
                          ? 'text-rose-700'
                          : row.status === 'menipis'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {getStockStatusLabel(row.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
