import { cn } from '@/lib/utils';
import { type JSX } from 'react';

const STYLE = `
  .df-float {
    animation: df-float 7s ease-in-out infinite;
    transform-box: fill-box;
    transform-origin: center;
  }
  .df-steam {
    opacity: 0.55;
    animation: df-steam 3.4s ease-in-out infinite;
    transform-box: fill-box;
    transform-origin: center;
  }
  .df-steam-2 { animation-delay: 0.8s; }
  .df-steam-3 { animation-delay: 1.6s; }
  .df-sparkle {
    opacity: 0.85;
    animation: df-sparkle 3.8s ease-in-out infinite;
    transform-box: fill-box;
    transform-origin: center;
  }
  .df-sparkle-2 { animation-delay: 1.4s; }

  @keyframes df-float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-5px); }
  }
  @keyframes df-steam {
    0% { opacity: 0; transform: translateY(10px) scale(0.96); }
    35% { opacity: 0.75; }
    100% { opacity: 0; transform: translateY(-22px) scale(1.04); }
  }
  @keyframes df-sparkle {
    0%, 100% { opacity: 0.35; transform: scale(0.85) rotate(-6deg); }
    50% { opacity: 1; transform: scale(1.08) rotate(6deg); }
  }

  @media (prefers-reduced-motion: reduce) {
    .df-anim { animation: none !important; }
  }
`;

type KitchenIllustrationProps = {
  className?: string;
};

/**
 * Ilustrasi dapur dekoratif untuk halaman auth (inline SVG).
 * Memakai token tema (`currentColor`, `fill-card`, `fill-warning`) supaya
 * otomatis mengikuti mode terang/gelap tanpa mengubah palet di index.css.
 */
export function KitchenIllustration({
  className,
}: KitchenIllustrationProps): JSX.Element {
  return (
    <svg
      viewBox="0 0 900 520"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="presentation"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
      className={cn('h-auto w-full text-foreground', className)}
    >
      <style>{STYLE}</style>

      <g
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Meja & bayangan */}
        <path d="M58 446 H842" className="stroke-foreground/25" />
        <ellipse cx="204" cy="449" rx="126" ry="9" className="fill-black/10 dark:fill-black/35" stroke="none" />
        <ellipse cx="450" cy="449" rx="94" ry="9" className="fill-black/10 dark:fill-black/35" stroke="none" />
        <ellipse cx="690" cy="449" rx="120" ry="9" className="fill-black/10 dark:fill-black/35" stroke="none" />

        {/* Topi chef */}
        <g className="df-float df-anim">
          <path
            d="M137 198 C101 192 93 150 125 128 C121 90 159 70 185 88 C189 62 221 62 225 88 C251 70 289 90 285 128 C317 150 309 192 273 198 Z"
            className="fill-card"
          />
          <rect x="139" y="196" width="132" height="34" rx="10" className="fill-card" />
          <path
            d="M181 208 V218 M205 208 V218 M229 208 V218"
            className="stroke-foreground/35"
            strokeWidth={3}
          />
        </g>

        {/* Kilau di sekitar topi */}
        <g className="fill-warning" stroke="none">
          <path
            d="M326 80 Q332 90 342 96 Q332 102 326 112 Q320 102 310 96 Q320 90 326 80 Z"
            className="df-sparkle df-anim"
          />
          <path
            d="M92 68 Q96 75 103 79 Q96 83 92 90 Q88 83 81 79 Q88 75 92 68 Z"
            className="df-sparkle df-sparkle-2 df-anim"
          />
        </g>

        {/* Clipboard resep */}
        <g>
          <rect x="360" y="180" width="180" height="250" rx="14" className="fill-card" />
          <rect x="420" y="156" width="60" height="36" rx="10" className="fill-[#D9A77D] dark:fill-[#8a674c]" />
          <rect x="440" y="164" width="20" height="10" rx="5" className="fill-card" strokeWidth={3} />

          {/* Baris 1 */}
          <rect x="386" y="222" width="28" height="28" rx="8" strokeWidth={3} />
          <path d="M394 236 L399 241 L409 229" className="stroke-[#73865A] dark:stroke-[#9DB183]" strokeWidth={4} />
          <path d="M434 232 H514" className="stroke-foreground/30" strokeWidth={6} />
          <path d="M434 248 H486" className="stroke-foreground/20" strokeWidth={4} />

          {/* Baris 2 */}
          <rect x="386" y="282" width="28" height="28" rx="8" strokeWidth={3} />
          <path d="M394 296 L399 301 L409 289" className="stroke-[#73865A] dark:stroke-[#9DB183]" strokeWidth={4} />
          <path d="M434 292 H504" className="stroke-foreground/30" strokeWidth={6} />
          <path d="M434 308 H478" className="stroke-foreground/20" strokeWidth={4} />

          {/* Baris 3 */}
          <rect x="386" y="342" width="28" height="28" rx="8" strokeWidth={3} />
          <path d="M394 356 L399 361 L409 349" className="stroke-[#73865A] dark:stroke-[#9DB183]" strokeWidth={4} />
          <path d="M434 352 H496" className="stroke-foreground/30" strokeWidth={6} />
          <path d="M434 368 H466" className="stroke-foreground/20" strokeWidth={4} />
        </g>

        {/* Panci + uap */}
        <g>
          <path
            d="M593 354 H572 a18 18 0 0 0 0 36 H593 Z"
            className="fill-[#DDAF84] dark:fill-[#7a5c44]"
          />
          <path
            d="M787 354 H808 a18 18 0 0 1 0 36 H787 Z"
            className="fill-[#DDAF84] dark:fill-[#7a5c44]"
          />
          <path
            d="M590 336 H790 L774 424 Q771 438 756 438 H624 Q609 438 606 424 Z"
            className="fill-[#E3B98F] dark:fill-[#8a6a50]"
          />
          <path
            d="M618 360 Q613 392 616 414"
            className="stroke-white/55 dark:stroke-white/10"
            strokeWidth={6}
          />
          <path
            d="M594 318 Q606 284 690 284 Q774 284 786 318 Z"
            className="fill-[#EBC9A5] dark:fill-[#9a785a]"
          />
          <rect x="582" y="318" width="216" height="22" rx="11" className="fill-[#EBC9A5] dark:fill-[#9a785a]" />
          <rect x="674" y="270" width="32" height="16" rx="8" className="fill-[#D9A77D] dark:fill-[#8a674c]" />
        </g>

        <g className="stroke-foreground/40">
          <path
            d="M646 262 C634 240 658 224 646 200 C638 184 648 168 644 154"
            className="df-steam df-anim"
          />
          <path
            d="M690 256 C678 232 704 214 690 190 C682 174 692 160 688 146"
            className="df-steam df-steam-2 df-anim"
          />
          <path
            d="M734 262 C722 240 746 224 734 200 C726 184 736 168 732 154"
            className="df-steam df-steam-3 df-anim"
          />
        </g>

        {/* Talenan + sayur */}
        <g>
          <rect x="80" y="408" width="250" height="30" rx="14" className="fill-[#DDAF84] dark:fill-[#86664c]" />

          {/* Daun hijau */}
          <path
            d="M142 408 C106 396 98 356 122 336 C148 344 156 382 142 408 Z"
            className="fill-[#8FA174] dark:fill-[#6F8058]"
          />
          <path
            d="M148 408 C136 366 152 326 176 314 C196 336 186 384 148 408 Z"
            className="fill-[#73865A] dark:fill-[#5f7049]"
          />
          <path
            d="M156 408 C160 372 180 344 202 338 C214 362 198 394 156 408 Z"
            className="fill-[#8FA174] dark:fill-[#6F8058]"
          />
          <path
            d="M130 386 Q124 364 126 348 M160 386 Q166 358 174 336"
            className="stroke-foreground/30"
            strokeWidth={3}
          />

          {/* Tomat */}
          <circle cx="226" cy="384" r="26" className="fill-[#D97C57] dark:fill-[#B9654A]" />
          <path
            d="M226 360 L214 350 M226 360 L238 350 M226 360 L226 346"
            className="stroke-[#73865A] dark:stroke-[#8FA174]"
            strokeWidth={4}
          />
          <path
            d="M210 376 Q209 368 214 363"
            className="stroke-white/55 dark:stroke-white/15"
            strokeWidth={4}
          />

          {/* Wortel */}
          <path
            d="M274 350 Q298 368 310 400 Q314 410 304 406 Q276 392 264 362 Z"
            className="fill-[#E9AC65] dark:fill-[#B9824C]"
          />
          <path
            d="M274 350 Q260 336 252 332 M274 350 Q270 330 264 320 M274 350 Q284 332 294 328"
            className="stroke-[#73865A] dark:stroke-[#8FA174]"
            strokeWidth={4}
          />
        </g>
      </g>
    </svg>
  );
}
