import { type JSX } from 'react';
import loginImage from '@/assets/images/login-image.jpg';
import { BookOpen, RotateCcwKey, Mic, Scale, Table } from 'lucide-react';
import { LoginForm } from '@/components/LoginForm';
import { Card, CardContent, CardTitle } from '@/components/ui/card';

const FEATURES = [
  { icon: Mic, label: 'Catat Transaksi Hands-free Suara AI' },
  { icon: Scale, label: 'Otomatisasi Fluktuasi Bahan Baku' },
  { icon: Table, label: 'Ikhtisar Laba Rugi Tabular' },
];

function Login(): JSX.Element {
  return (
    <div className="bg-background text-primary flex min-h-dvh flex-col lg:h-dvh lg:flex-row">
      {/* kiri */}
      <section className="flex flex-col items-center lg:h-full lg:w-1/2 lg:items-start lg:justify-between lg:gap-6 lg:overflow-y-auto lg:bg-muted/40 lg:p-10">
        {/* intro khusus mobile */}
        <div className="mx-auto flex flex-col items-center gap-4 p-5 text-center lg:hidden">
          <div className="bg-accent text-accent-foreground mt-2 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider">
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
            <span>Buku Kas & HPP Digital</span>
          </div>
          <h1 className="font-heading text-2xl">Masuk ke Dapur Anda</h1>
          <p className="text-muted-foreground text-sm">
            Kelola kalkulasi HPP resep, pencatatan kas suara, dan omzet harian
            dengan presisi.
          </p>
        </div>

        {/* intro khusus desktop */}
        <div className="hidden lg:block">
          <p className="text-muted-foreground text-xs uppercase tracking-widest">
            Jurnal Operasional & Finansial
          </p>
          <p className="font-heading mt-3 text-3xl">Dapur Fiku</p>
          <h1 className="font-heading mt-6 text-4xl leading-tight xl:text-5xl">
            Presisi Buku Kas, <br />
            <em>Mudah dilakukan!</em>
          </h1>
        </div>

        {/* gambar: mobile tinggi tetap, desktop mengisi sisa ruang (flex-1) */}
        <div className="relative mx-auto w-11/12 max-w-md overflow-hidden rounded-2xl shadow-sm lg:mx-0 lg:min-h-40 lg:w-full lg:max-w-none lg:flex-1">
          <img
            src={loginImage}
            alt="Edisi Baker & FnB Artisan"
            className="h-30 w-full object-cover lg:absolute lg:inset-0 lg:h-full"
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-transparent" />
          <div className="absolute bottom-3.5 left-4 flex items-center gap-2 text-white">
            <BookOpen className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              SMART F&B MANAGEMENT
            </span>
          </div>
        </div>

        {/* testimoni + chip fitur: hanya desktop */}
        <div className="hidden flex-col gap-5 lg:flex">
          <blockquote className="bg-background rounded-2xl p-5 shadow-sm">
            <p className="font-heading text-lg leading-relaxed">
              “Sejak menghitung HPP otomatis per gramatur, margin Chiffon Pandan
              kami naik terukur dari 35% menjadi 58%.”
            </p>
            <footer className="mt-3 text-sm">
              <strong>Bu Ratna Hardjono</strong>
              <span className="text-muted-foreground block">
                Pendiri, Pandan & Co. Artisan Bakery
              </span>
            </footer>
          </blockquote>

          <ul className="flex flex-wrap gap-2">
            {FEATURES.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="bg-background flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold shadow-sm"
              >
                <Icon className="h-4 w-4" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* kanan */}
      <section className="flex flex-1 flex-col items-center lg:h-full lg:w-1/2 lg:overflow-y-auto lg:px-12">
        <div className="flex w-full flex-1 flex-col items-center justify-center">
          <div className="w-full max-w-md flex items-center justify-center">
            <LoginForm />
          </div>

          {/* kartu privasi: hanya mobile */}
          <Card className="bg-secondary mt-5 flex w-11/12 max-w-md flex-row items-start gap-3 p-2 ring-0 hover:ring-1 lg:hidden">
            <div className="bg-foreground/5 shrink-0 rounded-full p-1">
              <RotateCcwKey />
            </div>
            <CardContent className="flex-1 p-0">
              <CardTitle>Kerahasiaan Formula Dapur</CardTitle>
              Data formula resep, kalkulasi HPP, dan catatan omzet harian Anda
              terenkripsi privat secara otomatis.
            </CardContent>
          </Card>
        </div>

        {/* footer */}
        <footer className="text-muted-foreground mb-5 mt-8 flex flex-col items-center text-center text-xs">
          <span>Dapur Fiku &copy; 2026. All rights reserved.</span>
          <span>
            Made with <span className="text-red-500">❤️</span> by A26-CS073
          </span>
        </footer>
      </section>
    </div>
  );
}

export default Login;
