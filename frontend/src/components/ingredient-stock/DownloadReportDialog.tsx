import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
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

function DownloadReportForm({ onClose }: { onClose: () => void }) {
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

  const noData = !isLoading && !loadError && ingredients.length === 0;
  const blocked = isExporting || isLoading || Boolean(loadError) || noData;

  // Menangani proses validasi dan ekspor laporan.
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');

    if (period === 'custom') {
      if (!startDate || !endDate) {
        setErrorMessage('Lengkapi tanggal awal dan akhir.');
        document.getElementById(!startDate ? 'start-date' : 'end-date')?.focus();
        return;
      }
      if (startDate > endDate) {
        setErrorMessage('Tanggal akhir tidak boleh lebih awal dari tanggal awal.');
        document.getElementById('end-date')?.focus();
        return;
      }
    }

    setIsExporting(true);

    try {
      await exportStockReport({
        ingredients,
        movements,
        period,
        format,
        startDate,
        endDate,
      });
      toast.success('Laporan berhasil diunduh');
      onClose();
    } catch (error) {
      console.error('Gagal mengunduh laporan:', error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Terjadi kesalahan saat membuat laporan.'
      );
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
        {noData && (
          <p className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
            Belum ada bahan baku untuk dilaporkan.
          </p>
        )}

        {loadError && (
          <p className="rounded-lg border border-expense/30 bg-expense/10 p-3 text-sm text-expense">
            Data bahan baku gagal dimuat: {loadError}
          </p>
        )}

        <div className="space-y-2">
          <Label htmlFor="report-period">Periode Laporan</Label>
          <select
            id="report-period"
            value={period}
            onChange={(event) => {
              setPeriod(event.target.value as ReportPeriod);
              setErrorMessage('');
            }}
            className="h-11 w-full rounded-md border bg-background px-3 text-sm sm:h-10"
          >
            <option value="week">Mingguan (7 hari terakhir)</option>
            <option value="month">Bulanan (bulan ini)</option>
            <option value="custom">Rentang Tanggal Sendiri</option>
            <option value="all">Semua Data</option>
          </select>
        </div>

        {period === 'custom' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="start-date">Dari Tanggal</Label>
              <input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(event) => {
                  setStartDate(event.target.value);
                  setErrorMessage('');
                }}
                className="h-11 w-full rounded-md border bg-background px-3 text-sm sm:h-10"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end-date">Sampai Tanggal</Label>
              <input
                id="end-date"
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => {
                  setEndDate(event.target.value);
                  setErrorMessage('');
                }}
                className="h-11 w-full rounded-md border bg-background px-3 text-sm sm:h-10"
              />
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="report-format">Format File</Label>
          <select
            id="report-format"
            value={format}
            onChange={(event) => setFormat(event.target.value as ReportFormat)}
            className="h-11 w-full rounded-md border bg-background px-3 text-sm sm:h-10"
          >
            <option value="xlsx">Excel (.xlsx)</option>
            <option value="pdf">PDF (.pdf)</option>
          </select>
          <p className="text-xs text-muted-foreground">
            Laporan berisi data bahan baku dan riwayat pergerakan stok sesuai
            periode.
          </p>
        </div>
      </div>

      <div className="border-t border-border bg-muted/30 px-5 py-4 sm:px-6">
        {errorMessage && (
          <p
            role="alert"
            className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {errorMessage}
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full sm:h-9 sm:w-auto"
            disabled={isExporting}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            type="submit"
            className="h-11 w-full sm:h-9 sm:w-auto"
            disabled={blocked}
          >
            {isExporting ? 'Menyiapkan...' : 'Download Laporan'}
          </Button>
        </div>
      </div>
    </form>
  );
}

export default function DownloadReportDialog({
  open,
  onOpenChange,
}: DownloadReportDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="border-b border-border px-5 py-5 pr-14 text-left sm:px-6 sm:pr-14">
          <DialogTitle>Download Laporan Stok</DialogTitle>
          <DialogDescription>
            Pilih periode dan format laporan yang ingin diunduh.
          </DialogDescription>
        </DialogHeader>

        <DownloadReportForm
          key={open ? 'open' : 'closed'}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
