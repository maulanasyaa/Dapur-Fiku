import { Mic, PenLine } from 'lucide-react';
import { useState } from 'react';

import AppSidebar from '@/components/sidebar/AppSidebar';
import { useAppPreferences } from '@/providers/app-preferences';
import ManualPanel from '@/components/transactions/ManualPanel';
import VoicePanel from '@/components/transactions/VoicePanel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

type Mode = 'voice' | 'manual';

// "!" menimpa style default shadcn (Radix: data-state, Base UI: data-active).
const triggerClass = [
  'relative z-10 h-12 w-full gap-2 rounded-full border-transparent bg-transparent text-sm font-semibold shadow-none',
  'text-muted-foreground! transition-colors duration-300 hover:text-foreground motion-reduce:transition-none',
  'data-[state=active]:border-transparent! data-[state=active]:bg-transparent! data-[state=active]:text-primary-foreground! data-[state=active]:shadow-none!',
  'data-active:border-transparent! data-active:bg-transparent! data-active:text-primary-foreground! data-active:shadow-none!',
  'dark:data-[state=active]:bg-transparent! dark:data-active:bg-transparent!',
  'focus-visible:border-transparent focus-visible:ring-ring/40',
].join(' ');

function Transactions() {
  // Subscribe ke preferensi agar format uang re-render saat berubah.
  useAppPreferences();
  const [mode, setMode] = useState<Mode>('voice');

  return (
    <AppSidebar>
      <div className="mx-auto w-full max-w-md px-4 py-4 sm:max-w-xl lg:max-w-6xl lg:px-8 lg:py-8">
        <header className="mb-4 lg:mb-8">
          <h1 className="font-heading text-3xl font-semibold lg:text-5xl">
            Catat Transaksi
          </h1>
          <p className="mt-1 hidden text-muted-foreground lg:block">
            Catat penjualan dan belanja bahan lewat suara atau isi manual.
          </p>
        </header>

        <Tabs
          value={mode}
          onValueChange={(v) => setMode(v as Mode)}
          className="gap-4 lg:gap-6"
        >
          <TabsList className="relative grid h-auto! w-full grid-cols-2 gap-0 rounded-full bg-secondary p-1.5 group-data-horizontal/tabs:h-auto! lg:w-96">
            <span
              aria-hidden
              className={cn(
                'absolute inset-y-1.5 left-1.5 w-[calc(50%-0.375rem)] rounded-full bg-primary shadow-sm',
                'transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none',
                mode === 'manual' ? 'translate-x-full' : 'translate-x-0'
              )}
            />
            <TabsTrigger value="voice" className={triggerClass}>
              <Mic className="size-4" />
              Mode Suara
            </TabsTrigger>
            <TabsTrigger value="manual" className={triggerClass}>
              <PenLine className="size-4" />
              Mode Manual
            </TabsTrigger>
          </TabsList>

          <TabsContent value="voice">
            <VoicePanel />
          </TabsContent>
          <TabsContent value="manual">
            <ManualPanel />
          </TabsContent>
        </Tabs>
      </div>
    </AppSidebar>
  );
}

export default Transactions;
