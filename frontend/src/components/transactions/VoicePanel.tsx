import {
  ArrowRight,
  CircleCheck,
  Mic,
  Quote,
  RotateCcw,
  Square,
} from 'lucide-react';
import { useState, useRef, type ReactNode } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { ExtractResult } from './transactions-form';

const EXAMPLES = [
  'Saya beli ayam 5 kg, harga per kg Rp50.000',
  'Jual 20 pcs Ayam Goreng, satu pcsnya Rp10.000, bayar transfer',
  'Bayar listrik bulan ini Rp350.000',
];

const TIPS = [
  'Maksimal 2 barang dalam satu ucapan.',
  'Untuk penjualan, sebutkan nama produk persis seperti di menu (mis. "Ayam Goreng", bukan "Ayam").',
  'Sebutkan jumlah, satuan, dan harga.',
  'Contoh harga: "Rp50.000" atau "lima puluh ribu".',
];

// tinggi tiap batang waveform (%) + delay animasi
const BARS = [32, 52, 92, 100, 60, 82, 36];

interface VoicePanelProps {
  /** Hasil parse AI mentah; parent yang menampung item. */
  onResult?: (result: ExtractResult) => void;
  /** Konten pengganti kartu info kanan (mis. kartu penampung). */
  side?: ReactNode;
}

export default function VoicePanel({ onResult, side }: VoicePanelProps) {
  const {
    status,
    transcript,
    confidence,
    error,
    isSupported,
    start,
    stop,
    reset,
  } = useSpeechRecognition('id-ID');

  const listening = status === 'listening';
  const hasTranscript = transcript.length > 0;

  const [processing, setProcessing] = useState(false);
  // Guard sinkron anti double-submit (klik ganda sebelum state render).
  const processingRef = useRef(false);

  const handleProcess = async () => {
    if (processingRef.current) return;
    processingRef.current = true;
    setProcessing(true);
    try {
      const { data } = await api.post<ExtractResult>('/ai/extract', {
        text: transcript,
      });
      onResult?.(data);
      // Bersihkan transkrip setelah berhasil masuk penampung.
      reset();
      toast.success('Item ditambahkan ke draf transaksi');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal memproses suara'
      );
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6">
      {/* Info / Penampung — di mobile di atas, di desktop di kanan */}
      {side && <div className="lg:order-2">{side}</div>}

      <div className="space-y-4 lg:order-1">
        {/* Tips (card kecil di atas voice card) */}
        <Card className="gap-0 rounded-2xl border-0 py-0 shadow-sm">
          <CardContent className="flex flex-wrap items-center gap-x-4 gap-y-1.5 p-4">
            {TIPS.map((tip) => (
              <span key={tip} className="text-xs text-muted-foreground">
                • {tip}
              </span>
            ))}
          </CardContent>
        </Card>

        {/* Mic */}
        <Card className="gap-0 rounded-2xl border-0 py-0 shadow-sm">
          <CardContent className="relative flex flex-col items-center gap-6 overflow-hidden px-5 py-8 lg:py-12">
            <div
              aria-hidden
              className={cn(
                'pointer-events-none absolute left-1/2 top-1/2 size-72 -translate-x-1/2 -translate-y-1/3 rounded-full bg-info/10 blur-3xl transition-opacity',
                listening ? 'opacity-100' : 'opacity-60'
              )}
            />

            <Badge
              variant="secondary"
              className="relative gap-2 rounded-full px-3 py-1.5 text-xs font-semibold tracking-wider"
            >
              <span
                className={cn(
                  'size-2 rounded-full',
                  listening ? 'animate-pulse bg-destructive' : 'bg-success'
                )}
              />
              {listening ? 'SEDANG MENDENGARKAN' : 'SIAP MENDENGARKAN'}
            </Badge>

            <div
              aria-hidden
              className="relative flex h-16 items-center gap-2.5"
            >
              {BARS.map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${h}%`, animationDelay: `${i * 90}ms` }}
                  className={cn(
                    'w-2 rounded-full bg-primary/70 transition-opacity',
                    i === 3 && 'bg-primary',
                    listening
                      ? 'animate-pulse motion-reduce:animate-none'
                      : 'opacity-80'
                  )}
                />
              ))}
            </div>

            <div className="relative flex flex-col items-center gap-3">
              <Button
                type="button"
                onClick={listening ? stop : start}
                disabled={!isSupported}
                aria-pressed={listening}
                aria-label={listening ? 'Berhenti merekam' : 'Mulai merekam'}
                className={cn(
                  'size-28 rounded-full shadow-lg transition-shadow sm:size-32 [&_svg]:size-9',
                  listening && 'ring-8 ring-destructive/20'
                )}
              >
                {listening ? <Square className="fill-current" /> : <Mic />}
              </Button>
              <p className="text-sm font-medium text-muted-foreground">
                {!isSupported
                  ? 'Browser ini belum mendukung input suara'
                  : listening
                    ? 'Ketuk untuk berhenti'
                    : 'Ketuk untuk mulai bicara'}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Transkrip */}
        <Card className="gap-0 rounded-2xl border-0 py-0 shadow-sm">
          <CardContent className="space-y-3 p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground">
                <span
                  className={cn(
                    'size-2 rounded-full',
                    listening ? 'animate-pulse bg-destructive' : 'bg-success'
                  )}
                />
                TRANSKRIP LANGSUNG
              </h3>
              {confidence !== null && (
                <span className="flex items-center gap-1 text-sm font-medium text-success">
                  <CircleCheck className="size-4" aria-hidden />
                  {Math.round(confidence * 100)}% Akurat
                </span>
              )}
            </div>

            <div
              aria-live="polite"
              className="min-h-20 rounded-xl bg-muted p-4 text-base leading-relaxed lg:min-h-28"
            >
              {hasTranscript ? (
                transcript
              ) : (
                <span className="text-muted-foreground">
                  Menunggu ucapan...
                </span>
              )}
            </div>

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Aksi: proses & konfirmasi (langsung di bawah transkrip) */}
        <div className="flex flex-col gap-3 lg:flex-row-reverse">
          <Button
            type="button"
            size="lg"
            disabled={!hasTranscript || listening || processing}
            onClick={handleProcess}
            className="h-14 w-full rounded-full text-base font-semibold lg:w-auto lg:flex-1"
          >
            {processing ? 'Memproses...' : 'Proses & Konfirmasi'}
            {!processing && <ArrowRight />}
          </Button>
          {hasTranscript && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={reset}
              disabled={listening}
              className="h-14 rounded-full lg:px-6"
            >
              <RotateCcw />
              Ulangi
            </Button>
          )}
        </div>

        {/* Contoh kalimat */}
        <Card className="gap-0 rounded-2xl border-0 py-0 shadow-sm">
          <CardContent className="space-y-2 p-5">
            <p className="text-sm font-semibold">Contoh ucapan</p>
            <ul className="space-y-2">
              {EXAMPLES.map((text) => (
                <li
                  key={text}
                  className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2.5 text-sm italic text-muted-foreground"
                >
                  <Quote className="size-3.5 shrink-0" aria-hidden />
                  <span>“{text}”</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
