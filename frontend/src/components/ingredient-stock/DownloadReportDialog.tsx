import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

import { useIngredients } from '@/providers/IngredientsContext';
import {
  exportStockReport,
  type ReportPeriod,
  type ReportFormat,
} from '@/utils/stockReportExport';

interface DownloadReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function DownloadReportDialog({
  open,
  onOpenChange,
}: DownloadReportDialogProps) {
  // Mengambil data bahan baku dan riwayat stok dari Context.
  const {
    ingredients,
    movements,
    isLoading,
    error: loadError,
  } = useIngredients();

  // Menyimpan pilihan periode, format, dan tanggal laporan.
  const [period, setPeriod] = useState<ReportPeriod>('month');
  const [format, setFormat] = useState<ReportFormat>('xlsx');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Mengatur status proses ekspor dan pesan kesalahan.
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Menangani proses validasi dan ekspor laporan.
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');

    // Memastikan rentang tanggal khusus sudah diisi.
    if (period === 'custom' && (!startDate || !endDate)) {
      setErrorMessage('Silakan lengkapi tanggal awal dan akhir.');
      return;
    }

    setIsExporting(true);

    try {
      // Memanggil fungsi ekspor berdasarkan data dan pilihan pengguna.
      await exportStockReport({
        ingredients,
        movements,
        period,
        format,
        startDate,
        endDate,
      });

      onOpenChange(false);
    } catch (error) {
      // Menampilkan pesan jika proses ekspor mengalami kegagalan.
      console.error('Gagal mengunduh laporan:', error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Terjadi kesalahan saat membuat laporan.'
      );
    } finally {
      // Mengakhiri status loading setelah proses selesai.
      setIsExporting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Download Laporan Stok</DialogTitle>
          <DialogDescription>
            Pilih periode dan format laporan yang ingin diunduh.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="report-period">Periode Laporan</Label>

            {/* Memilih periode data yang akan diekspor. */}
            <select
              id="report-period"
              value={period}
              onChange={(event) =>
                setPeriod(event.target.value as ReportPeriod)
              }
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="week">Mingguan</option>
              <option value="month">Bulanan</option>
              <option value="custom">Rentang Tanggal Sendiri</option>
              <option value="all">Semua Data</option>
            </select>
          </div>

          {/* Menampilkan input tanggal jika periode khusus dipilih. */}
          {period === 'custom' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="start-date">Dari Tanggal</Label>
                <input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  required
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="end-date">Sampai Tanggal</Label>
                <input
                  id="end-date"
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(event) => setEndDate(event.target.value)}
                  required
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="report-format">Format File</Label>

            {/* Memilih format file laporan Excel atau PDF. */}
            <select
              id="report-format"
              value={format}
              onChange={(event) =>
                setFormat(event.target.value as ReportFormat)
              }
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="xlsx">Excel (.xlsx)</option>
              <option value="pdf">PDF (.pdf)</option>
            </select>
          </div>

          {/* Menampilkan pesan kesalahan validasi atau ekspor. */}
          {errorMessage && (
            <p className="text-sm text-destructive">{errorMessage}</p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isExporting}
            >
              Batal
            </Button>

            {/* Menonaktifkan tombol selama proses ekspor berlangsung. */}
            <Button
              type="submit"
              disabled={isExporting || isLoading || Boolean(loadError)}
            >
              {isExporting ? 'Menyiapkan...' : 'Download Laporan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
