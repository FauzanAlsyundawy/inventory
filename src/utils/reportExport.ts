import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  formatDateID,
  formatNumberID,
  getStockStatusLabel,
  getTodayDateString,
  type ItemRecapRow,
  type MutationReportRow,
} from './warehouseLogic';

export interface ExportMutationReportParams {
  rows: MutationReportRow[];
  recapRows: ItemRecapRow[];
  dateFrom?: string;
  dateTo?: string;
}

function buildPeriodLabel(dateFrom?: string, dateTo?: string): string {
  if (dateFrom && dateTo) {
    return `${formatDateID(dateFrom)} s.d. ${formatDateID(dateTo)}`;
  }
  if (dateFrom) {
    return `Mulai ${formatDateID(dateFrom)}`;
  }
  if (dateTo) {
    return `Sampai ${formatDateID(dateTo)}`;
  }
  return 'Semua Periode';
}

function buildFilenameSuffix(dateFrom?: string, dateTo?: string): string {
  if (dateFrom && dateTo) return `${dateFrom}_sd_${dateTo}`;
  if (dateFrom) return `mulai_${dateFrom}`;
  if (dateTo) return `sampai_${dateTo}`;
  return getTodayDateString();
}

export function exportMutationReportPDF({
  rows,
  recapRows,
  dateFrom,
  dateTo,
}: ExportMutationReportParams): string {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const periodLabel = buildPeriodLabel(dateFrom, dateTo);
  const generatedDate = formatDateID(getTodayDateString());
  const totalIn = rows.reduce((sum, r) => sum + r.inQuantity, 0);
  const totalOut = rows.reduce((sum, r) => sum + r.outQuantity, 0);

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('LokaGudang — Laporan Mutasi Barang', 14, 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Periode Laporan: ${periodLabel}   |   Dicetak: ${generatedDate}`, 14, 22);
  doc.text(
    `Total Transaksi: ${formatNumberID(rows.length)}   |   Total Masuk: +${formatNumberID(totalIn)}   |   Total Keluar: -${formatNumberID(totalOut)}   |   Selisih Bersih: ${totalIn - totalOut >= 0 ? '+' : ''}${formatNumberID(totalIn - totalOut)}`,
    14,
    27.5,
  );

  // Table 1: Detailed Mutation Table
  const tableBody = rows.map((row) => [
    formatDateID(row.date),
    row.referenceCode,
    `${row.itemName}\n(${row.itemSku})`,
    row.inQuantity > 0 ? `+${formatNumberID(row.inQuantity)} ${row.unit}` : '-',
    row.outQuantity > 0 ? `-${formatNumberID(row.outQuantity)} ${row.unit}` : '-',
    `${formatNumberID(row.endingPeriodStock)} ${row.unit}`,
    row.counterparty,
  ]);

  autoTable(doc, {
    startY: 32,
    head: [
      [
        'Tanggal',
        'No. Referensi',
        'Nama Barang',
        'Jumlah Masuk',
        'Jumlah Keluar',
        'Sisa Stok Akhir Periode',
        'Pemasok / Tujuan',
      ],
    ],
    body:
      tableBody.length > 0
        ? tableBody
        : [['-', '-', 'Tidak ada transaksi mutasi pada periode ini', '-', '-', '-', '-']],
    foot: [
      [
        '',
        '',
        'TOTAL MUTASI PERIODE',
        `+${formatNumberID(totalIn)}`,
        `-${formatNumberID(totalOut)}`,
        '',
        '',
      ],
    ],
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 25 },
      1: { cellWidth: 33 },
      2: { cellWidth: 64 },
      3: { halign: 'right', cellWidth: 27 },
      4: { halign: 'right', cellWidth: 27 },
      5: { halign: 'right', cellWidth: 33 },
      6: { cellWidth: 48 },
    },
  });

  // Table 2: Item Ending Stock Summary
  if (recapRows.length > 0) {
    const finalY =
      (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ??
      120;
    const nextStartY = finalY > 155 ? 20 : finalY + 12;
    if (finalY > 155) {
      doc.addPage();
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Rekapitulasi Mutasi & Sisa Stok Akhir Periode per Barang', 14, nextStartY);

    autoTable(doc, {
      startY: nextStartY + 4,
      head: [
        [
          'SKU',
          'Nama Barang',
          'Kategori',
          'Total Masuk',
          'Total Keluar',
          'Selisih Bersih',
          'Sisa Stok Akhir Periode',
          'Status Stok',
        ],
      ],
      body: recapRows.map((item) => [
        item.sku,
        item.name,
        item.category,
        `+${formatNumberID(item.totalIn)} ${item.unit}`,
        `-${formatNumberID(item.totalOut)} ${item.unit}`,
        `${item.netChange >= 0 ? '+' : ''}${formatNumberID(item.netChange)} ${item.unit}`,
        `${formatNumberID(item.currentStock)} ${item.unit}`,
        getStockStatusLabel(item.status),
      ]),
      theme: 'grid',
      styles: {
        fontSize: 8,
        cellPadding: 2.2,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: [51, 65, 85],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 23 },
        1: { cellWidth: 60 },
        2: { cellWidth: 40 },
        3: { halign: 'right', cellWidth: 27 },
        4: { halign: 'right', cellWidth: 27 },
        5: { halign: 'right', cellWidth: 27 },
        6: { halign: 'right', cellWidth: 31 },
        7: { cellWidth: 22 },
      },
    });
  }

  const filename = `laporan-mutasi-barang-${buildFilenameSuffix(dateFrom, dateTo)}.pdf`;
  doc.save(filename);
  return filename;
}

export function exportMutationReportExcel({
  rows,
  recapRows,
  dateFrom,
  dateTo,
}: ExportMutationReportParams): string {
  const periodLabel = buildPeriodLabel(dateFrom, dateTo);
  const generatedDate = formatDateID(getTodayDateString());
  const totalIn = rows.reduce((sum, r) => sum + r.inQuantity, 0);
  const totalOut = rows.reduce((sum, r) => sum + r.outQuantity, 0);

  const wb = XLSX.utils.book_new();

  // Sheet 1: Detail Mutasi Barang
  const detailAoA: (string | number)[][] = [
    ['LOKAGUDANG — LAPORAN MUTASI BARANG'],
    [`Periode: ${periodLabel}`, '', `Dicetak: ${generatedDate}`],
    [],
    [
      'Tanggal',
      'No. Referensi',
      'SKU',
      'Nama Barang',
      'Satuan',
      'Jumlah Masuk',
      'Jumlah Keluar',
      'Sisa Stok Setelah Transaksi',
      'Sisa Stok Akhir Periode',
      'Pemasok / Tujuan',
      'Catatan',
    ],
    ...rows.map((row) => [
      row.date,
      row.referenceCode,
      row.itemSku,
      row.itemName,
      row.unit,
      row.inQuantity,
      row.outQuantity,
      row.stockAfterTransaction,
      row.endingPeriodStock,
      row.counterparty,
      row.notes,
    ]),
    ['TOTAL', '', '', '', '', totalIn, totalOut, '', '', '', ''],
  ];

  const detailSheet = XLSX.utils.aoa_to_sheet(detailAoA);
  detailSheet['!cols'] = [
    { wch: 13 },
    { wch: 20 },
    { wch: 12 },
    { wch: 36 },
    { wch: 10 },
    { wch: 14 },
    { wch: 14 },
    { wch: 24 },
    { wch: 22 },
    { wch: 30 },
    { wch: 32 },
  ];
  XLSX.utils.book_append_sheet(wb, detailSheet, 'Mutasi Barang');

  // Sheet 2: Rekap Akhir Periode
  const recapAoA: (string | number)[][] = [
    ['REKAPITULASI MUTASI & SISA STOK AKHIR PERIODE'],
    [`Periode: ${periodLabel}`, '', `Dicetak: ${generatedDate}`],
    [],
    [
      'SKU',
      'Nama Barang',
      'Kategori',
      'Lokasi Rak',
      'Satuan',
      'Total Masuk',
      'Total Keluar',
      'Selisih Bersih',
      'Sisa Stok Akhir Periode',
      'Batas Stok Minimum',
      'Status Stok',
    ],
    ...recapRows.map((item) => [
      item.sku,
      item.name,
      item.category,
      item.location,
      item.unit,
      item.totalIn,
      item.totalOut,
      item.netChange,
      item.currentStock,
      item.minStock,
      getStockStatusLabel(item.status),
    ]),
  ];

  const recapSheet = XLSX.utils.aoa_to_sheet(recapAoA);
  recapSheet['!cols'] = [
    { wch: 12 },
    { wch: 36 },
    { wch: 24 },
    { wch: 14 },
    { wch: 10 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 22 },
    { wch: 18 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, recapSheet, 'Rekap Per Barang');

  const filename = `laporan-mutasi-barang-${buildFilenameSuffix(dateFrom, dateTo)}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
}
