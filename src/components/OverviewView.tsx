import { AlertTriangle, ArrowDownLeft, ArrowRight, ArrowUpRight, Bell, X } from 'lucide-react';
import { FlowBarChart } from './FlowBarChart';
import {
  formatCurrencyIDR,
  formatDateID,
  formatNumberID,
  getStockStatusLabel,
  type DailyFlowPoint,
  type DashboardMetrics,
  type LowStockAlert,
  type StockTransaction,
} from '../utils/warehouseLogic';

interface OverviewViewProps {
  metrics: DashboardMetrics;
  dailyFlow: DailyFlowPoint[];
  lowStockAlerts: LowStockAlert[];
  globalMinThreshold: number | null;
  onChangeGlobalMinThreshold: (next: number | null) => void;
  alertBannerDismissed: boolean;
  onDismissAlertBanner: () => void;
  recentTransactions: StockTransaction[];
  onQuickRestock: (itemId: string, suggestedQty?: number) => void;
  onNavigateLedger: () => void;
  onNavigateInventory: () => void;
  onNavigateReports: () => void;
}

export function OverviewView({
  metrics,
  dailyFlow,
  lowStockAlerts,
  globalMinThreshold,
  onChangeGlobalMinThreshold,
  alertBannerDismissed,
  onDismissAlertBanner,
  recentTransactions,
  onQuickRestock,
  onNavigateLedger,
  onNavigateInventory,
  onNavigateReports,
}: OverviewViewProps) {
  const outOfStockAlerts = lowStockAlerts.filter((a) => a.severity === 'habis');
  const lowOnlyAlerts = lowStockAlerts.filter((a) => a.severity === 'menipis');

  return (
    <div className="space-y-6">
      {/* Minimum Stock Notification Banner on Dashboard */}
      {lowStockAlerts.length > 0 && !alertBannerDismissed && (
        <section
          role="alert"
          aria-label="Notifikasi Peringatan Stok Minimum"
          className="bg-amber-50/85 border border-amber-200 rounded-xl px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3 min-w-0">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">
                Peringatan Stok Minimum: {lowStockAlerts.length} barang perlu segera dipesan ulang
              </p>
              <p className="mt-0.5 text-xs text-slate-700 leading-relaxed">
                {outOfStockAlerts.length > 0 && (
                  <span className="font-semibold text-rose-700">
                    {outOfStockAlerts.length} barang habis
                  </span>
                )}
                {outOfStockAlerts.length > 0 && lowOnlyAlerts.length > 0 && ' · '}
                {lowOnlyAlerts.length > 0 && (
                  <span className="font-medium text-amber-800">
                    {lowOnlyAlerts.length} barang di bawah batas minimum
                  </span>
                )}
                {' — '}
                Prioritas utama:{' '}
                <span className="font-medium text-slate-900">
                  {lowStockAlerts
                    .slice(0, 2)
                    .map((a) => `${a.item.name} (${formatNumberID(a.item.stock)} ${a.item.unit})`)
                    .join(', ')}
                </span>
                {lowStockAlerts.length > 2 ? `, dan ${lowStockAlerts.length - 2} lainnya.` : '.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
            <button
              type="button"
              onClick={() =>
                onQuickRestock(
                  lowStockAlerts[0].item.id,
                  lowStockAlerts[0].suggestedReorderQty,
                )
              }
              className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Pesan Ulang Sekarang
            </button>
            <button
              type="button"
              onClick={onDismissAlertBanner}
              aria-label="Sembunyikan banner peringatan stok"
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-amber-100 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* Unified 4-Column KPI Strip (single elevation, hairline dividers) */}
      <section
        aria-label="Ringkasan Metrik Gudang"
        className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 overflow-hidden"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Stok Gudang</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatNumberID(metrics.totalUnits)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {formatNumberID(metrics.totalSku)} jenis barang aktif · {formatCurrencyIDR(metrics.totalInventoryValue)}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Barang Masuk (30 Hari)</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            +{formatNumberID(metrics.periodInUnits)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {metrics.periodInCount} transaksi · Hari ini +{formatNumberID(metrics.todayInUnits)} unit
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Barang Keluar (30 Hari)</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-rose-700">
            -{formatNumberID(metrics.periodOutUnits)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {metrics.periodOutCount} transaksi · Hari ini -{formatNumberID(metrics.todayOutUnits)} unit
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Notifikasi Stok Minimum</p>
          <p
            className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
              outOfStockAlerts.length > 0
                ? 'text-rose-700'
                : lowStockAlerts.length > 0
                  ? 'text-amber-700'
                  : 'text-emerald-700'
            }`}
          >
            {lowStockAlerts.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {outOfStockAlerts.length} habis · {lowOnlyAlerts.length} di bawah minimum
          </p>
        </div>
      </section>

      {/* Main 2-Column Row: 7-Day Flow Chart + Minimum Stock Notification Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <FlowBarChart data={dailyFlow} />
        </section>

        <section className="lg:col-span-5 xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-start gap-2.5">
              <Bell className="w-4 h-4 text-slate-700 shrink-0 mt-1" aria-hidden="true" />
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Notifikasi Stok Minimum
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pantau barang yang perlu dipesan ulang
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="global-min-threshold"
                className="text-xs text-slate-500 whitespace-nowrap"
              >
                Batas min. global:
              </label>
              <input
                id="global-min-threshold"
                type="number"
                min={0}
                step={1}
                placeholder="Per SKU"
                value={globalMinThreshold === null ? '' : String(globalMinThreshold)}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  if (val === '') {
                    onChangeGlobalMinThreshold(null);
                  } else {
                    const num = Number(val);
                    if (Number.isFinite(num) && num >= 0) {
                      onChangeGlobalMinThreshold(num === 0 ? null : Math.floor(num));
                    }
                  }
                }}
                className="w-24 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {lowStockAlerts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm font-medium text-slate-900">Semua stok di atas batas minimum</p>
              <p className="mt-1 text-xs text-slate-500 max-w-xs">
                Belum ada barang yang perlu dipesan ulang. Anda dapat mengubah batas minimum per barang di menu Data Barang.
              </p>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-slate-100 mt-1 flex-1">
                {lowStockAlerts.slice(0, 6).map((alert) => (
                  <li
                    key={alert.item.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {alert.item.name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-x-1.5 text-xs text-slate-500 whitespace-nowrap overflow-hidden">
                        <span className="font-mono shrink-0">{alert.item.sku}</span>
                        <span aria-hidden="true" className="shrink-0">·</span>
                        <span className="font-mono tabular-nums text-slate-700 truncate">
                          {formatNumberID(alert.item.stock)}/{formatNumberID(alert.threshold)} {alert.item.unit}
                        </span>
                        <span aria-hidden="true" className="shrink-0">·</span>
                        <span
                          className={`shrink-0 ${
                            alert.severity === 'habis'
                              ? 'font-semibold text-rose-700'
                              : 'font-semibold text-amber-700'
                          }`}
                        >
                          {getStockStatusLabel(alert.severity)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onQuickRestock(alert.item.id, alert.suggestedReorderQty)
                      }
                      aria-label={`Pesan ulang ${alert.item.name}`}
                      className="px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      Pesan Ulang (+{alert.suggestedReorderQty})
                    </button>
                  </li>
                ))}
              </ul>

              <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  {lowStockAlerts.length > 6
                    ? `Menampilkan 6 dari ${lowStockAlerts.length} peringatan`
                    : `${lowStockAlerts.length} barang perlu perhatian`}
                </span>
                <button
                  type="button"
                  onClick={onNavigateInventory}
                  className="font-medium text-slate-700 hover:text-slate-950 transition-colors whitespace-nowrap"
                >
                  Kelola Batas Stok
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Recent Incoming & Outgoing Transactions Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Mutasi Keluar Masuk Terbaru
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Catatan pergerakan barang terakhir di gudang
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onNavigateReports}
              className="text-xs font-medium text-slate-600 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Unduh Laporan PDF / Excel
            </button>
            <button
              type="button"
              onClick={onNavigateLedger}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-900 hover:text-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Lihat Semua Mutasi</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-900">Belum ada transaksi tercatat</p>
            <p className="mt-1 text-xs text-slate-500">
              Mulai catat barang masuk atau keluar menggunakan tombol di bagian atas.
            </p>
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
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Stok Akhir</th>
                  <th className="py-2.5 px-5">Pemasok / Tujuan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentTransactions.slice(0, 6).map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-5 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatDateID(tx.date)}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-700 whitespace-nowrap">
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
                    <td className="py-3 px-4">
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
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatNumberID(tx.stockAfter)} {tx.unit}
                    </td>
                    <td className="py-3 px-5 text-slate-600 max-w-[240px] truncate">
                      {tx.counterparty}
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
