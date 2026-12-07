# Tahap 3 — Implementasi Database

## File yang dibuat atau diubah

| File (di `backend/`) | Perubahan |
|---|---|
| `prisma/schema.prisma` | Model `Transaction`, `TransactionItem`, dan relasinya |
| `prisma/migrations/20261207035708_add_transactions/` | SQL migrasi |
| `src/config/db.ts` | Zona waktu koneksi dikunci ke UTC |
| `vitest.config.ts`, `tests/setup.ts` | Pengaturan test dan database test |
| `tests/transaction-schema.test.ts` | Test schema, stok, dan timezone |

## Isi migrasi

Hanya **menambah**: dua tabel baru, satu kolom nullable
`StockMovement.transactionItemId`, index, dan FK. Tidak ada kolom atau data lama
yang dihapus atau diubah.

## Cara menjalankan

Jalankan dari folder `backend/`. Nama file konfigurasi Prisma di project ini
tidak standar, jadi `--config` wajib ditulis.

```bash
npx prisma migrate deploy --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts
npm test
```

Folder `generated/` tidak masuk Git, jadi `generate` perlu dijalankan di tiap
komputer.

## Database test

Test memakai `TEST_DATABASE_URL`, atau `DATABASE_URL` dengan akhiran `_test`
(contoh: `dapur_fiku_test`). Test menolak berjalan jika nama database tidak
berakhiran `_test`, karena isinya dihapus tiap test.

Menyiapkan atau memperbarui database test (PowerShell, ganti nilai di dalam
kurung sudut dengan milikmu, jangan di-commit):

```powershell
$env:DATABASE_URL = "postgresql://postgres:<password>@localhost:5432/dapur_fiku_test"
npx prisma migrate deploy --config prisma7.config.ts
Remove-Item Env:DATABASE_URL
```

## Timezone

**Masalah:** Prisma mengirim jam dalam UTC tanpa penanda zona. Pada database
berzona `+07`, kolom `TIMESTAMPTZ` menafsirkannya sebagai jam lokal, sehingga
`createdAt` tersimpan **7 jam mundur**. Test menemukan hal ini.

**Perbaikan:** `src/config/db.ts` membuka koneksi dengan `-c timezone=UTC`.

**Hasil:** `createdAt` tepat, `date` tidak bergeser, dan kolom waktu tabel lama
tidak terpengaruh.

Catatan: `date` dan `StockMovement.date` tersimpan sebagai tengah malam UTC.
Di zona Indonesia harinya tetap sama, tetapi jangan tampilkan jamnya
(akan terbaca 07.00 WIB). Untuk jam, pakai `createdAt`.

## Hasil pemeriksaan

13 test lulus (Node 22.19.0; project meminta Node 24, belum diuji di sana).

| Pemeriksaan | Hasil |
|---|---|
| Stok awal, `in`, `out`, `adjustment` | Tetap berjalan, `transactionItemId` = `NULL` |
| Satu item hanya punya satu movement | Dijaga constraint unik |
| Hapus bahan | `itemName` dan `unit` di riwayat tetap ada |
| `requestId` sama, user sama | Ditolak (`P2002`) |
| `paymentStatus` kosong | Tersimpan sebagai `NULL` |
| Migrasi di database development | Berhasil, jumlah data lama tidak berubah |

Saat bahan dihapus, `StockMovement` milik bahan itu ikut terhapus. Ini perilaku
lama (`onDelete: Cascade`) yang tidak diubah.

`npm run lint` belum bisa dijalankan: paket `typescript-eslint` yang dipakai
`eslint.config.js` tidak terpasang (sudah begitu sebelum tahap ini).

## Risiko stok tertimpa (diperbaiki di Tahap 4)

> Bagian ini mencatat kondisi saat Tahap 3. Perbaikannya ada di
> [03-implementasi-backend.md](03-implementasi-backend.md).

`createStockMovement` di `ingredient.service.ts` membaca stok **di luar**
database transaction, lalu menulis angka hasil hitungannya.

| Langkah | Stok |
|---|---|
| Awal | 10 |
| Penyesuaian manual membaca stok | 10 |
| Pembelian menambah 5 | 15 |
| Penyesuaian manual menulis 10 + 2 | **12** (seharusnya 17) |

Risiko ini **terbukti** oleh test `RISIKO yang sudah ada`. Memakai `increment`
pada pembelian tidak cukup, karena yang menimpa adalah kode lama.

Usulan (menunggu persetujuan): `in` memakai `increment`, `out` memakai
`decrement` dengan syarat stok mencukupi, semuanya di dalam transaction.
Setelah diperbaiki, harapan test diubah dari 12 menjadi 17.

## Yang belum ditangani: `paymentStatus` kosong di frontend

Database sudah mendukung `NULL`, tetapi **frontend belum**. Saat ini aman karena
riwayat masih memakai data contoh. Wajib diubah di Tahap 5, sebelum data asli
ditampilkan:

| File (di `frontend/src/`) | Perubahan |
|---|---|
| `types/transaction.ts` | `status` dan `paymentStatus` boleh `null`; `ingredientId` boleh `null` |
| `components/transaction-history/TransactionTable.tsx` | Tampilkan `-` jika status kosong |
| `components/transaction-history/detail/TransactionInfo.tsx` | Sama |
| `components/transaction-history/EditTransactionDialog.tsx` | Tangani status kosong |
| `pages/TransactionHistory.tsx` | Sesuaikan konversi data |

## Catatan untuk `requestId` (Tahap 4 dan 6)

- Frontend membuat `requestId` sekali untuk satu isian form.
- Jika gagal lalu dicoba lagi, `requestId` yang **sama** dikirim.
- `requestId` baru dibuat hanya setelah penyimpanan berhasil.

Perlu diputuskan di Tahap 4: jika kiriman pertama sebenarnya sudah tersimpan,
percobaan ulang akan mendapat `409`. Usulan: backend mengembalikan transaksi
yang sudah ada, supaya pengguna tidak mengira penyimpanan gagal.
