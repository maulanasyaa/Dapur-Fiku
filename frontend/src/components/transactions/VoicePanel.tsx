import {
  ArrowRight,
  CircleCheck,
  Loader2,
  Mic,
  Quote,
  RotateCcw,
  Square,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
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
  /** Hasil parse AI mentah; parent yang menampung item. Kembalikan jumlah item yang ditambahkan. */
  onResult?: (result: ExtractResult) => number | void;
  /** Konten pengganti kartu info kanan (mis. kartu penampung). */
  side?: ReactNode;
  /** Panel sedang aktif (dipakai saat tab disembunyikan tetapi tetap mounted). */
  active?: boolean;
}

export default function VoicePanel({
  onResult,
  side,
  active = true,
}: VoicePanelProps) {
  const {
    status,
    transcript,
    confidence,
    error,
    isSupported,
    start,
    stop,
    reset,
    updateTranscript,
  } = useSpeechRecognition('id-ID');

  const listening = status === 'listening';
  const hasTranscript = transcript.trim().length > 0;

  const [processing, setProcessing] = useState(false);
  // Guard sinkron anti double-submit (klik ganda sebelum state render).
  const processingRef = useRef(false);

  // Jika pengguna pindah tab saat merekam, hentikan mikrofon.
  useEffect(() => {
    if (!active && listening) stop();
  }, [active, listening, stop]);

  const handleProcess = async () => {
    if (processingRef.current || !hasTranscript) return;
    processingRef.current = true;
    setProcessing(true);
    try {
      const { data } = await api.post<ExtractResult>('/ai/extract', {
        text: transcript.trim(),
      });
      const added = onResult?.(data) ?? 1;
      if (added === 0) {
        toast.error(
          'Tidak ada item yang dikenali. Periksa transkrip lalu coba lagi.'
        );
        return;
      }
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

  const badgeLabel = listening
    ? 'SEDANG MENDENGARKAN'
    : status === 'error'
      ? 'MENDENGARKAN GAGAL'
      : 'SIAP MENDENGARKAN';
  const dotClass = listening
    ? 'animate-pulse bg-destructive motion-reduce:animate-none'
    : status === 'error'
      ? 'bg-destructive'
      : 'bg-success';

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6">
      <div className="space-y-4 lg:col-start-1 lg:row-start-1">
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
              aria-live="polite"
              className="relative gap-2 rounded-full px-3 py-1.5 text-xs font-semibold tracking-wider"
            >
              <span className={cn('size-2 rounded-full', dotClass)} />
              {badgeLabel}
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
                disabled={!isSupported || processing}
                aria-pressed={listening}
                aria-busy={processing}
                aria-label={
                  processing
                    ? 'Memproses transkrip'
                    : listening
                      ? 'Berhenti merekam'
                      : 'Mulai merekam'
                }
                className={cn(
                  'size-28 rounded-full shadow-lg transition-shadow sm:size-32 [&_svg]:size-9',
                  listening && 'ring-8 ring-destructive/20'
                )}
              >
                {processing ? (
                  <Loader2 className="animate-spin motion-reduce:animate-none" />
                ) : listening ? (
                  <Square className="fill-current" />
                ) : (
                  <Mic />
                )}
              </Button>
              <p className="text-sm font-medium text-muted-foreground">
                {!isSupported
                  ? 'Browser ini belum mendukung input suara'
                  : processing
                    ? 'Memproses transkrip...'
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
              <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground">
                <span className={cn('size-2 rounded-full', dotClass)} />
                TRANSKRIP LANGSUNG
              </h2>
              {confidence !== null && (
                <span className="flex items-center gap-1 text-sm font-medium text-success">
                  <CircleCheck className="size-4" aria-hidden />
                  {Math.round(confidence * 100)}% Akurat
                </span>
              )}
            </div>

            <textarea
              id="voice-transcript"
              value={transcript}
              onChange={(e) => updateTranscript(e.target.value)}
              readOnly={listening || processing}
              placeholder="Menunggu ucapan..."
              aria-label="Transkrip suara"
              aria-describedby={
                error ? 'voice-error' : 'voice-transcript-hint'
              }
              className="min-h-20 w-full resize-y rounded-xl border-0 bg-muted p-4 text-base leading-relaxed text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 read-only:cursor-default lg:min-h-28"
            />
            <p
              id="voice-transcript-hint"
              className="text-xs text-muted-foreground"
            >
              Periksa dan koreksi transkrip sebelum diproses.
            </p>

            {error && (
              <p
                id="voice-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {error}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Aksi: proses & konfirmasi */}
        <div className="flex flex-col gap-3 lg:flex-row-reverse">
          <Button
            type="button"
            size="lg"
            disabled={!hasTranscript || listening || processing}
            onClick={handleProcess}
            aria-busy={processing}
            className="h-14 w-full rounded-full text-base font-semibold lg:w-auto lg:flex-1"
          >
            {processing ? 'Memproses...' : 'Proses & Konfirmasi'}
            {processing ? (
              <Loader2 className="animate-spin motion-reduce:animate-none" />
            ) : (
              <ArrowRight />
            )}
          </Button>
          {hasTranscript && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={reset}
              disabled={listening || processing}
              className="h-14 rounded-full lg:px-6"
            >
              <RotateCcw />
              Ulangi
            </Button>
          )}
        </div>
      </div>

      {/* Info / Penampung — di mobile setelah aksi, di desktop di kanan */}
      {side && (
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {side}
        </div>
      )}

      {/* Panduan — sekunder, di bawah aksi */}
      <div className="space-y-4 lg:col-start-1 lg:row-start-2">
        <Card className="gap-0 rounded-2xl border-0 py-0 shadow-sm">
          <CardContent className="space-y-3 p-5">
            <h2 className="text-sm font-semibold">Tips agar mudah dikenali</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
              {TIPS.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="gap-0 rounded-2xl border-0 py-0 shadow-sm">
          <CardContent className="space-y-3 p-5">
            <h2 className="text-sm font-semibold">Contoh ucapan</h2>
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
