import AppSidebar from '@/components/sidebar/AppSidebar';

export default function BahanbakuStok() {
  return (
    <AppSidebar>
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <h1 className="font-heading text-3xl font-semibold sm:text-4xl">
          Bahan Baku & Manajemen Stok
        </h1>

        <p className="mt-2 text-muted-foreground">
          Kelola bahan baku dan persediaan usaha Anda.
        </p>
      </main>
    </AppSidebar>
  );
}
