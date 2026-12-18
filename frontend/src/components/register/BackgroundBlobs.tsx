import { cn } from '@/lib/utils';

/**
 * Blob organik animasi latar belakang.
 * Animasi hanya untuk gerak halus; `prefers-reduced-motion` mematikannya.
 */
export function BackgroundBlobs({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden dark:opacity-30 motion-reduce:*:animate-none',
        className
      )}
    >
      {/* Top organic blob */}
      <svg
        viewBox="0 0 800 900"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute -top-24 -left-20 w-[560px] opacity-55"
      >
        <defs>
          <linearGradient id="blobSoft" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FCEBDD" />
            <stop offset="100%" stopColor="#F2D2B5" />
          </linearGradient>
        </defs>
        <g>
          <path
            d="M80 -120 C220 -180 380 -100 420 20
               C470 150 370 220 240 210
               C110 200 10 110 20 0 Z"
            fill="url(#blobSoft)"
          >
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 0; 0 14; 0 0"
              dur="9s"
              repeatCount="indefinite"
            />
          </path>
        </g>
      </svg>

      {/* Blob bawah-kiri */}
      <svg
        viewBox="0 0 800 900"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute -bottom-24 -left-28 w-[560px] opacity-50"
      >
        <defs>
          <linearGradient id="blobWarm" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F5D9BC" />
            <stop offset="100%" stopColor="#E9B98F" />
          </linearGradient>
        </defs>
        <g>
          <path
            d="M-180 520 C-80 390 70 400 160 500
               C260 610 190 760 60 820
               C-60 880 -190 800 -210 680 Z"
            fill="url(#blobWarm)"
          >
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 0; 10 -12; 0 0"
              dur="12s"
              repeatCount="indefinite"
            />
          </path>
        </g>
      </svg>
    </div>
  );
}
