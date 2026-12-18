export function TransactionDetailSkeleton() {
  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4 motion-safe:animate-pulse lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)] lg:gap-6 lg:p-6"
      aria-busy="true"
      aria-label="Memuat detail transaksi"
    >
      <div className="flex flex-col gap-4 lg:pr-6">
        <div className="h-10 w-40 rounded-full bg-muted" />
        <div className="h-12 w-56 rounded-lg bg-muted" />
        <div className="h-48 w-full rounded-xl bg-muted" />
      </div>
      <div className="flex flex-col gap-4 lg:pl-6">
        <div className="hidden h-8 w-40 rounded-lg bg-muted lg:block" />
        <div className="h-56 w-full rounded-2xl bg-muted" />
      </div>
    </div>
  );
}
