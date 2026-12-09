import { useState } from 'react';
import { Sparkles } from 'lucide-react';

import { TanyaDialog } from '@/components/tanya/TanyaDialog';

export function TanyaFab() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label="Tanya AI"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-4 z-50 flex size-11 items-center justify-center rounded-full border border-border bg-card text-card-foreground shadow-md transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
      >
        <Sparkles className="size-5" aria-hidden />
      </button>

      <TanyaDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
