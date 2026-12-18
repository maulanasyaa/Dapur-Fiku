// Menyaring riwayat stok berdasarkan periode.
// Membuat laporan bahan baku dan kondisi stok.
// Membuat Excel berisi dua sheet.
// Membuat PDF ukuran A4 landscape.

import * as XLSX from 'xlsx-js-style';
import type { UserOptions } from 'jspdf-autotable';

import type { Ingredient, StockMovement } from '@/types/ingredient-stock';
import {
  getIngredientStatus,
  INGREDIENT_STATUS,
} from '@/lib/ingredient-status';

export type ReportPeriod = 'week' | 'month' | 'custom' | 'all';
export type ReportFormat = 'xlsx' | 'pdf';

interface ExportReportOptions {
  ingredients: Ingredient[];
  movements: StockMovement[];
  period: ReportPeriod;
  format: ReportFormat;
  startDate?: string;
  endDate?: string;
}

type Value = string | number | Date;

const INGREDIENT_HEADERS = [
  'Kode',
  'Nama Bahan',
  'Kategori',
  'Satuan',
  'Harga',
  'Stok',
  'Minimum',
  'Status',
  'Nilai Persediaan',
];
const MOVEMENT_HEADERS = [
  'Tanggal',
  'Nama Bahan',
  'Jenis',
  'Jumlah',
  'Satuan',
  'Catatan',
];
// Urutan kolom "Harga" dan "Nilai Persediaan" yang ditulis sebagai Rupiah.
const MONEY_COLUMNS = [4, 8];
const STATUS_COLUMN = 7;

// Lebar dan perataan kolom tabel PDF.
const INGREDIENT_PDF_COLUMNS = {
  1: { cellWidth: 65 },
  3: { halign: 'center' },
  4: { halign: 'right' },
  5: { halign: 'center' },
  6: { halign: 'center' },
  7: { halign: 'center' },
  8: { halign: 'right' },
} as const;
const MOVEMENT_PDF_COLUMNS = {
  1: { cellWidth: 65 },
  3: { halign: 'center' },
  4: { halign: 'center' },
} as const;

// shortcut: backend hanya mengirim 100 pergerakan terbaru, ganti peringatan ini
// dengan filter tanggal di backend jika riwayat harus selalu lengkap.
const MOVEMENT_LIMIT = 100;
const LIMIT_WARNING =
  'Peringatan: hanya 100 pergerakan stok terbaru yang dimuat, riwayat mungkin tidak lengkap.';
const ADJUSTMENT_NOTE =
  'Pada jenis Penyesuaian, kolom Jumlah adalah stok setelah disesuaikan.';

const STATUS_COLORS: Record<string, { text: string; background: string }> = {
  Kritis: { text: '9C0006', background: 'F8D7DA' },
  Menipis: { text: '7F6000', background: 'FFF2CC' },
  Aman: { text: '14532D', background: 'E2F0D9' },
};

const formatNumber = (value: number) =>
  value.toLocaleString('id-ID', { maximumFractionDigits: 2 });

const formatDate = (date: Date, month: '2-digit' | 'long' = '2-digit') =>
  date.toLocaleDateString('id-ID', { day: '2-digit', month, year: 'numeric' });

// Menentukan rentang tanggal berdasarkan periode laporan.
function getDateRange(
  period: ReportPeriod,
  startDate?: string,
  endDate?: string
) {
  const now = new Date();
  let start: Date;
  let end = new Date(now);
  // Sampai akhir hari: pergerakan dari transaksi tercatat pukul 07.00 WIB.
  end.setHours(23, 59, 59, 999);

  if (period === 'week') {
    // Mengambil data tujuh hari terakhir.
    start = new Date(now);
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
  } else if (period === 'month') {
    // Mengambil data sejak awal bulan berjalan.
    start = new Date(now.getFullYear(), now.getMonth(), 1);
  } else if (period === 'custom') {
    // Memvalidasi tanggal yang dipilih pengguna.
    if (!startDate || !endDate) {
      throw new Error('Tanggal awal dan akhir harus diisi.');
    }

    start = new Date(`${startDate}T00:00:00`);
    end = new Date(`${endDate}T23:59:59.999`);
  } else {
    return null;
  }

  // Memastikan tanggal awal tidak melewati tanggal akhir.
  if (start > end) {
    throw new Error('Rentang tanggal tidak valid.');
  }

  return { start, end };
}

// Batas status memakai sumber yang sama dengan kartu "Peringatan Stok".
function getStatus(item: Ingredient) {
  return INGREDIENT_STATUS[getIngredientStatus(item)].label;
}

// Menyusun data bahan baku dan riwayat pergerakan stok untuk laporan.
function createReportData(
  ingredients: Ingredient[],
  movements: StockMovement[],
  range: ReturnType<typeof getDateRange>
) {
  // Memfilter riwayat stok sesuai periode laporan.
  const filteredMovements = range
    ? movements.filter((movement) => {
        const date = new Date(movement.date);
        return date >= range.start && date <= range.end;
      })
    : movements;

  // Menyusun informasi bahan baku, urutannya mengikuti INGREDIENT_HEADERS.
  const ingredientRows: Value[][] = ingredients.map((item) => [
    item.code,
    item.name,
    item.category,
    item.unit,
    item.unitPrice,
    item.stock,
    item.minimumStock,
    getStatus(item),
    item.stock * item.unitPrice,
  ]);

  // Menyusun riwayat stok, urutannya mengikuti MOVEMENT_HEADERS.
  const movementRows: Value[][] = filteredMovements.map((movement) => {
    const ingredient = ingredients.find(
      (item) => item.id === movement.ingredientId
    );

    return [
      new Date(movement.date),
      ingredient?.name ?? 'Bahan tidak ditemukan',
      movement.type === 'in'
        ? 'Stok Masuk'
        : movement.type === 'out'
          ? 'Stok Keluar'
          : 'Penyesuaian',
      movement.quantity,
      ingredient?.unit ?? '-',
      movement.note || '-',
    ];
  });

  // Riwayat terpotong jika batas tercapai dan data tertua yang dimuat belum
  // melewati tanggal awal periode.
  const isTruncated =
    movements.length >= MOVEMENT_LIMIT &&
    (!range ||
      movements.every((movement) => new Date(movement.date) >= range.start));

  return {
    ingredientRows,
    movementRows,
    warning: isTruncated ? LIMIT_WARNING : '',
    period: range
      ? `${formatDate(range.start, 'long')} - ${formatDate(range.end, 'long')}`
      : 'Semua Data',
    printedAt: formatDate(new Date(), 'long'),
    totalValue: ingredients.reduce(
      (total, item) => total + item.stock * item.unitPrice,
      0
    ),
    totalCritical: ingredients.filter((item) => getStatus(item) === 'Kritis')
      .length,
    totalLow: ingredients.filter((item) => getStatus(item) === 'Menipis')
      .length,
  };
}

type ReportData = ReturnType<typeof createReportData>;

// ---------- Excel ----------

const border = { style: 'thin', color: { rgb: 'D0D7CC' } };
const cellStyle = {
  border: { top: border, bottom: border, left: border, right: border },
  alignment: { vertical: 'center', wrapText: true },
};

function boxStyle(background: string, color = '000000', size = 11) {
  return {
    ...cellStyle,
    alignment: { ...cellStyle.alignment, horizontal: 'center' },
    fill: { patternType: 'solid', fgColor: { rgb: background } },
    font: { bold: true, sz: size, color: { rgb: color } },
  };
}

function setStyle(
  sheet: XLSX.WorkSheet,
  row: number,
  column: number,
  style: object
) {
  const address = XLSX.utils.encode_cell({ r: row, c: column });
  sheet[address] ??= { t: 's', v: '' };
  sheet[address].s = style;
}

function numberFormat(value: number, column: number) {
  const prefix = MONEY_COLUMNS.includes(column) ? '"Rp"' : '';
  return `${prefix}${Number.isInteger(value) ? '#,##0' : '#,##0.00'}`;
}

// Tanggal disimpan sebagai angka Excel agar tetap bisa diurutkan dan difilter.
function toExcelDate(date: Date) {
  return (
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000 +
    25569
  );
}

// Menulis header dan isi tabel mulai dari baris tertentu, lalu memberi gaya.
function addTable(
  sheet: XLSX.WorkSheet,
  startRow: number,
  headers: string[],
  rows: Value[][],
  emptyMessage: string
) {
  const body = rows.length > 0 ? rows : [[emptyMessage]];

  XLSX.utils.sheet_add_aoa(
    sheet,
    [
      headers,
      ...body.map((row) =>
        row.map((value) => (value instanceof Date ? toExcelDate(value) : value))
      ),
    ],
    { origin: { r: startRow, c: 0 } }
  );

  headers.forEach((_, column) =>
    setStyle(sheet, startRow, column, boxStyle('2E6B1F', 'FFFFFF'))
  );

  body.forEach((row, index) =>
    row.forEach((value, column) => {
      let style: object = cellStyle;

      if (value instanceof Date) {
        style = { ...cellStyle, numFmt: 'dd/mm/yyyy' };
      } else if (typeof value === 'number') {
        style = { ...cellStyle, numFmt: numberFormat(value, column) };
      } else if (STATUS_COLORS[value] && column === STATUS_COLUMN) {
        const color = STATUS_COLORS[value];
        style = boxStyle(color.background, color.text);
      }

      setStyle(sheet, startRow + 1 + index, column, style);
    })
  );

  // Tombol filter pada baris header.
  sheet['!autofilter'] = {
    ref: XLSX.utils.encode_range({
      s: { r: startRow, c: 0 },
      e: { r: startRow + rows.length, c: headers.length - 1 },
    }),
  };

  // Lebar kolom mengikuti teks yang tampil (sama dengan PDF), bukan nilai
  // mentah seperti "Thu Jan 01 2026 ..." atau 215634.38000000003.
  sheet['!cols'] = headers.map((header, column) => ({
    wch: Math.min(
      45,
      Math.max(
        14,
        header.length + 6, // ruang tambahan untuk tombol filter
        ...rows.map((row) => String(toPdfText(row[column], column)).length + 6)
      )
    ),
  }));
}

function mergeCells(row: number, from: number, to: number) {
  return { s: { r: row, c: from }, e: { r: row, c: to } };
}

function exportExcel(data: ReportData, fileName: string) {
  // Sheet 1: judul, ringkasan, dan data bahan baku. Tabel mulai di baris 10.
  const ingredientSheet = XLSX.utils.aoa_to_sheet([
    ['LAPORAN BAHAN BAKU & STOK'],
    ['Dapur Fiku'],
    [`Periode: ${data.period}`],
    [`Dicetak pada: ${data.printedAt}`],
    [data.warning],
    [
      'Total Bahan',
      '',
      'Stok Kritis',
      '',
      'Stok Menipis',
      '',
      'Nilai Persediaan',
    ],
    [
      data.ingredientRows.length,
      '',
      data.totalCritical,
      '',
      data.totalLow,
      '',
      data.totalValue,
    ],
    [],
    ['Data Bahan Baku (Kondisi Saat Dicetak)'],
  ]);
  addTable(
    ingredientSheet,
    9,
    INGREDIENT_HEADERS,
    data.ingredientRows,
    'Belum ada data bahan baku.'
  );

  setStyle(ingredientSheet, 0, 0, boxStyle('D9EAD3', '14532D', 16));
  setStyle(ingredientSheet, 8, 0, boxStyle('E2F0D9'));
  [
    { column: 0, color: 'EAF4E4' },
    { column: 2, color: 'F8D7DA' },
    { column: 4, color: 'FFF2CC' },
    { column: 6, color: 'D9EAD3' },
  ].forEach(({ column, color }) => {
    setStyle(ingredientSheet, 5, column, boxStyle(color));
    setStyle(ingredientSheet, 6, column, {
      ...boxStyle(color, '000000', 16),
      numFmt: column === 6 ? numberFormat(data.totalValue, 4) : '#,##0',
    });
  });

  ingredientSheet['!merges'] = [
    ...[0, 1, 2, 3, 4, 8].map((row) => mergeCells(row, 0, 8)),
    ...[5, 6].flatMap((row) => [
      mergeCells(row, 0, 1),
      mergeCells(row, 2, 3),
      mergeCells(row, 4, 5),
      mergeCells(row, 6, 8),
    ]),
    ...(data.ingredientRows.length === 0 ? [mergeCells(10, 0, 8)] : []),
  ];

  // Sheet 2: riwayat stok. Tabel mulai di baris 7.
  const movementSheet = XLSX.utils.aoa_to_sheet([
    ['RIWAYAT STOK'],
    [`Periode: ${data.period}`],
    [`Dicetak pada: ${data.printedAt}`],
    [ADJUSTMENT_NOTE],
    [data.warning],
  ]);
  addTable(
    movementSheet,
    6,
    MOVEMENT_HEADERS,
    data.movementRows,
    'Tidak ada pergerakan stok pada periode ini.'
  );
  setStyle(movementSheet, 0, 0, boxStyle('D9EAD3', '14532D', 16));
  movementSheet['!merges'] = [
    ...[0, 1, 2, 3, 4].map((row) => mergeCells(row, 0, 5)),
    ...(data.movementRows.length === 0 ? [mergeCells(7, 0, 5)] : []),
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, ingredientSheet, 'Data Bahan Baku');
  XLSX.utils.book_append_sheet(workbook, movementSheet, 'Riwayat Stok');
  XLSX.writeFile(workbook, fileName);
}

// ---------- PDF ----------

function toPdfText(value: Value, column: number) {
  if (value instanceof Date) return formatDate(value);
  if (typeof value !== 'number') return value;
  return `${MONEY_COLUMNS.includes(column) ? 'Rp' : ''}${formatNumber(value)}`;
}

async function exportPdf(data: ReportData, fileName: string) {
  // Library PDF baru dimuat saat pengguna memilih PDF.
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc = new jsPDF({ orientation: 'landscape' });
  const left = 14;
  const right = 283;

  // Kepala laporan.
  doc.setTextColor('#12223F');
  doc.setFont('helvetica', 'bold').setFontSize(18);
  doc.text('LAPORAN BAHAN BAKU & STOK', left, 18);
  doc.setFont('helvetica', 'normal').setFontSize(11);
  doc.text('Dapur Fiku', left, 25);
  doc.setFontSize(10);
  doc.text(`Dicetak pada: ${data.printedAt}`, right, 18, { align: 'right' });
  doc.setDrawColor('#12223F').line(left, 29, right, 29);
  doc.text(`Periode: ${data.period}`, left, 36);
  doc.setTextColor('#9C0006').text(data.warning, left, 42);

  // Menulis judul bagian lalu tabelnya, mengembalikan posisi akhir tabel.
  function addSection(
    title: string,
    top: number,
    headers: string[],
    rows: Value[][],
    emptyMessage: string,
    columnStyles: UserOptions['columnStyles']
  ) {
    doc.setFillColor('#DCE3F1').rect(left, top, right - left, 8, 'F');
    doc.setTextColor('#12223F').setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(title, left + 3, top + 5.5);
    doc.setFont('helvetica', 'normal');

    autoTable(doc, {
      startY: top + 10,
      margin: { left, right: left, bottom: 18 },
      theme: 'grid',
      rowPageBreak: 'avoid',
      styles: { fontSize: 9, textColor: 20, valign: 'middle' },
      columnStyles,
      headStyles: {
        fillColor: '#CDD6E8',
        textColor: '#12223F',
        halign: 'center',
      },
      head: [headers],
      body:
        rows.length > 0
          ? rows.map((row) => row.map(toPdfText))
          : [[{ content: emptyMessage, colSpan: headers.length }]],
      didParseCell: ({ section, column, cell }) => {
        // Hanya tabel bahan yang punya nilai status pada kolom ini.
        const color = STATUS_COLORS[String(cell.raw)];
        if (section !== 'body' || column.index !== STATUS_COLUMN || !color) {
          return;
        }
        cell.styles.textColor = `#${color.text}`;
        cell.styles.fillColor = `#${color.background}`;
      },
    });

    return (doc as unknown as { lastAutoTable: { finalY: number } })
      .lastAutoTable.finalY;
  }

  const ingredientEnd = addSection(
    'A. Data Bahan Baku (Kondisi Saat Dicetak)',
    46,
    INGREDIENT_HEADERS,
    data.ingredientRows,
    'Belum ada data bahan baku.',
    INGREDIENT_PDF_COLUMNS
  );

  // Pindah halaman jika sisa ruang tidak cukup untuk bagian berikutnya.
  let movementTop = ingredientEnd + 8;
  if (movementTop > 165) {
    doc.addPage();
    movementTop = 14;
  }

  addSection(
    'B. Riwayat Stok',
    movementTop,
    MOVEMENT_HEADERS,
    data.movementRows,
    'Tidak ada pergerakan stok pada periode ini.',
    MOVEMENT_PDF_COLUMNS
  );

  // Catatan dan nomor halaman di bagian bawah.
  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    doc.setDrawColor('#12223F').line(left, 197, right, 197);
    doc.setFontSize(8).setTextColor('#12223F');
    doc.text(ADJUSTMENT_NOTE, left, 203);
    doc.text(`Halaman ${page} dari ${totalPages}`, right, 203, {
      align: 'right',
    });
  }

  doc.save(fileName);
}

// Mengekspor laporan stok ke format Excel atau PDF.
export async function exportStockReport({
  ingredients,
  movements,
  period,
  format,
  startDate,
  endDate,
}: ExportReportOptions) {
  // Menyiapkan data berdasarkan periode yang dipilih.
  const range = getDateRange(period, startDate, endDate);
  const data = createReportData(ingredients, movements, range);

  // Format sv-SE menghasilkan tanggal lokal YYYY-MM-DD.
  const fileName = `Laporan-Stok-${new Date().toLocaleDateString('sv-SE')}.${format}`;

  if (format === 'xlsx') {
    exportExcel(data, fileName);
  } else {
    await exportPdf(data, fileName);
  }
}
