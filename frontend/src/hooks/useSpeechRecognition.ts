import { useCallback, useEffect, useRef, useState } from 'react';

interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string; confidence: number };
}
interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type RecognitionCtor = new () => Recognition;

const getCtor = (): RecognitionCtor | undefined => {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export type SpeechStatus = 'idle' | 'listening' | 'error';

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'Izin mikrofon ditolak. Aktifkan di pengaturan browser.',
  'service-not-allowed':
    'Layanan pengenalan suara tidak diizinkan untuk browser ini.',
  'audio-capture':
    'Mikrofon tidak terdeteksi. Periksa perangkat audio Anda.',
  'no-speech':
    'Tidak ada suara terdeteksi. Coba bicara lebih dekat ke mikrofon.',
  network: 'Gagal terhubung ke layanan suara. Cek koneksi internet.',
  'language-not-supported':
    'Bahasa Indonesia belum didukung browser ini.',
  aborted: '',
};

export function useSpeechRecognition(lang = 'id-ID') {
  const recRef = useRef<Recognition | null>(null);
  const finalRef = useRef('');
  const [status, setStatus] = useState<SpeechStatus>('idle');
  const [transcript, setTranscript] = useState('');
  const [confidence, setConfidence] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isSupported = Boolean(getCtor());

  const start = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (e) => {
      let interim = '';
      const confs: number[] = [];
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) {
          const previous = finalRef.current;
          const separator = previous && !/\s$/.test(previous) ? ' ' : '';
          finalRef.current = `${previous}${separator}${r[0].transcript} `;
          confs.push(r[0].confidence);
        } else {
          interim += r[0].transcript;
        }
      }
      if (confs.length) {
        setConfidence(confs.reduce((a, b) => a + b, 0) / confs.length);
      }
      setTranscript((finalRef.current + interim).trim());
    };
    rec.onerror = (e) => {
      setError(ERROR_MESSAGES[e.error] ?? 'Suara tidak tertangkap. Coba lagi.');
      setStatus('error');
    };
    rec.onend = () =>
      setStatus((previous) => (previous === 'error' ? 'error' : 'idle'));

    recRef.current = rec;
    setError(null);
    try {
      rec.start();
      setStatus('listening');
    } catch {
      setError('Tidak dapat memulai mikrofon. Coba muat ulang halaman.');
      setStatus('error');
    }
  }, [lang]);

  const stop = useCallback(() => recRef.current?.stop(), []);

  const reset = useCallback(() => {
    finalRef.current = '';
    setTranscript('');
    setConfidence(null);
    setError(null);
    setStatus('idle');
  }, []);

  // Transkrip boleh dikoreksi pengguna sebelum diproses.
  const updateTranscript = useCallback((value: string) => {
    finalRef.current = value;
    setTranscript(value);
  }, []);

  useEffect(() => () => recRef.current?.abort(), []);

  return {
    status,
    transcript,
    confidence,
    error,
    isSupported,
    start,
    stop,
    reset,
    updateTranscript,
  };
}
