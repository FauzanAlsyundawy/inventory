import { useState } from 'react';
import {
  formatDateID,
  formatNumberID,
  type DailyFlowPoint,
} from '../utils/warehouseLogic';

interface FlowBarChartProps {
  data: DailyFlowPoint[];
}

export function FlowBarChart({ data }: FlowBarChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const maxValue = Math.max(
    10,
    ...data.map((d) => Math.max(d.inUnits, d.outUnits)),
  );
  // Round ceiling up to a clean axis tick step
  const step = maxValue <= 20 ? 5 : maxValue <= 100 ? 25 : Math.ceil(maxValue / 4 / 10) * 10;
  const axisMax = Math.max(step * 4, Math.ceil(maxValue / step) * step);
  const ticks = [0, axisMax * 0.25, axisMax * 0.5, axisMax * 0.75, axisMax];

  const chartHeight = 240;
  const chartWidth = 560;
  const padLeft = 42;
  const padRight = 12;
  const padTop = 14;
  const padBottom = 30;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;
  const groupW = plotW / Math.max(data.length, 1);
  const barW = Math.min(20, Math.max(10, groupW * 0.28));
  const barGap = 4;

  const focused = activeIndex !== null ? data[activeIndex] : data[data.length - 1];

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Arus Barang 7 Hari Terakhir
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Perbandingan volume unit barang masuk dan keluar per hari
          </p>
        </div>

        <div className="flex items-center gap-5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-600 shrink-0" aria-hidden="true" />
            <span>Barang Masuk</span>
          </span>
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-rose-600 shrink-0" aria-hidden="true" />
            <span>Barang Keluar</span>
          </span>
        </div>
      </div>

      {focused && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-xs text-slate-600 border-b border-slate-100">
          <span className="font-medium text-slate-900">
            {formatDateID(focused.date)}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono tabular-nums text-emerald-700">
            Masuk: +{formatNumberID(focused.inUnits)} unit ({focused.inCount} dok)
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono tabular-nums text-rose-700">
            Keluar: -{formatNumberID(focused.outUnits)} unit ({focused.outCount} dok)
          </span>
        </div>
      )}

      <div className="mt-4 flex-1 min-h-[240px] flex items-center">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label="Grafik batang perbandingan barang masuk dan barang keluar selama 7 hari terakhir"
        >
          {ticks.map((tick) => {
            const y = padTop + plotH - (tick / axisMax) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  x2={chartWidth - padRight}
                  y1={y}
                  y2={y}
                  stroke={tick === 0 ? '#CBD5E1' : '#F1F5F9'}
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono tabular-nums"
                >
                  {Math.round(tick)}
                </text>
              </g>
            );
          })}

          {data.map((point, index) => {
            const centerX = padLeft + index * groupW + groupW / 2;
            const inH = point.inUnits > 0 ? Math.max(3, (point.inUnits / axisMax) * plotH) : 0;
            const outH = point.outUnits > 0 ? Math.max(3, (point.outUnits / axisMax) * plotH) : 0;
            const inX = centerX - barW - barGap / 2;
            const outX = centerX + barGap / 2;
            const isHovered = activeIndex === index;

            return (
              <g
                key={point.date}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
                className="cursor-pointer"
              >
                <rect
                  x={padLeft + index * groupW + 2}
                  y={padTop}
                  width={Math.max(groupW - 4, 10)}
                  height={plotH}
                  rx={4}
                  className={isHovered ? 'fill-slate-100/80 transition-colors' : 'fill-transparent'}
                />

                {inH > 0 ? (
                  <rect
                    x={inX}
                    y={padTop + plotH - inH}
                    width={barW}
                    height={inH}
                    rx={2.5}
                    className="fill-emerald-600 transition-opacity duration-150"
                  />
                ) : (
                  <rect
                    x={inX}
                    y={padTop + plotH - 2}
                    width={barW}
                    height={2}
                    rx={1}
                    className="fill-slate-200"
                  />
                )}

                {outH > 0 ? (
                  <rect
                    x={outX}
                    y={padTop + plotH - outH}
                    width={barW}
                    height={outH}
                    rx={2.5}
                    className="fill-rose-600 transition-opacity duration-150"
                  />
                ) : (
                  <rect
                    x={outX}
                    y={padTop + plotH - 2}
                    width={barW}
                    height={2}
                    rx={1}
                    className="fill-slate-200"
                  />
                )}

                <text
                  x={centerX}
                  y={chartHeight - 8}
                  textAnchor="middle"
                  className={`text-[10.5px] font-mono tabular-nums ${
                    isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                  }`}
                >
                  {point.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
