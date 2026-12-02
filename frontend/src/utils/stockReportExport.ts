// Menyaring riwayat stok berdasarkan periode.
// Membuat laporan bahan baku dan kondisi stok.
// Membuat beberapa sheet Excel.
// Membuat beberapa CSV dan menggabungkannya menjadi ZIP.


import * as XLSX from 'xlsx';
import JSZip from 'jszip';

import type { Ingredient, StockMovement } from '@/types/ingredient-stock';

export type ReportPeriod = 'week' | 'month' | 'custom' | 'all';
export type ReportFormat = 'xlsx' | 'csv';

interface ExportReportOptions {
  ingredients: Ingredient[];
  movements: StockMovement[];
  period: ReportPeriod;
  format: ReportFormat;
  startDate?: string;
  endDate?: string;
}

// Menentukan rentang tanggal berdasarkan periode laporan.
function getDateRange(
  period: ReportPeriod,
  startDate?: string,
  endDate?: string
) {
  const now = new Date();
  let start: Date;
  let end = new Date(now);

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

  // Menyusun informasi bahan baku beserta nilai persediaannya.
  const ingredientRows = ingredients.map((item) => ({
    Kode: item.code,
    'Nama Bahan': item.name,
    Kategori: item.category,
    Satuan: item.unit,
    'Harga per Satuan': item.unitPrice,
    'Stok Saat Ini': item.stock,
    'Stok Minimum': item.minimumStock,
    Status: item.stock <= item.minimumStock ? 'Kritis' : 'Aman',
    'Nilai Persediaan': item.stock * item.unitPrice,
  }));

  // Menyusun riwayat stok berdasarkan nama dan jenis pergerakannya.
  const movementRows = filteredMovements.map((movement) => {
    const ingredient = ingredients.find(
      (item) => item.id === movement.ingredientId
    );

    return {
      Tanggal: new Date(movement.date).toLocaleString('id-ID'),
      'Nama Bahan': ingredient?.name ?? 'Bahan tidak ditemukan',
      Jenis:
        movement.type === 'in'
          ? 'Stok Masuk'
          : movement.type === 'out'
            ? 'Stok Keluar'
            : 'Penyesuaian',
      Jumlah: movement.quantity,
      Satuan: ingredient?.unit ?? '-',
      Catatan: movement.note,
    };
  });

  return { ingredientRows, movementRows };
}

// Mengekspor laporan stok ke format Excel atau CSV.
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
  const { ingredientRows, movementRows } = createReportData(
    ingredients,
    movements,
    range
  );

  // Membuat workbook dan worksheet untuk laporan.
  const workbook = XLSX.utils.book_new();

  const ingredientSheet = XLSX.utils.json_to_sheet(ingredientRows);
  const movementSheet = XLSX.utils.json_to_sheet(movementRows);

  // Menambahkan dua sheet ke dalam workbook Excel.
  XLSX.utils.book_append_sheet(workbook, ingredientSheet, 'Data Bahan Baku');
  XLSX.utils.book_append_sheet(workbook, movementSheet, 'Riwayat Stok');

  const fileDate = new Date().toISOString().slice(0, 10);

  if (format === 'xlsx') {
    // Mengunduh laporan dalam satu file Excel.
    XLSX.writeFile(workbook, `Laporan-Stok-${fileDate}.xlsx`);
    return;
  }

  // Mengemas dua file CSV ke dalam satu file ZIP.
  const zip = new JSZip();

  zip.file('Data-Bahan-Baku.csv', XLSX.utils.sheet_to_csv(ingredientSheet));

  zip.file('Riwayat-Stok.csv', XLSX.utils.sheet_to_csv(movementSheet));

  // Membuat dan mengunduh file ZIP.
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = `Laporan-Stok-${fileDate}.zip`;
  link.click();

  URL.revokeObjectURL(url);
}
