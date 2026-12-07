# Tahap 4 — Implementasi Backend

## File

| File (di `backend/src/`) | Tugas |
|---|---|
| `routes/transaction.routes.ts` | Daftar URL transaksi |
| `routes/index.ts` | Memasang `/transactions` setelah `authenticate` |
| `validators/transaction.validator.ts` | Aturan input per jenis (Zod) |
| `types/transaction.ts` | Bentuk data input |
| `controllers/transaction.controller.ts` | Ambil `userId` dari token, kirim response |
| `services/transaction.service.ts` | Logika simpan, stok, dan `requestId` |
| `services/ingredient.service.ts` | Perbaikan stok tertimpa |

Alur: `route → authenticate → validate → controller → service → database`.

## Endpoint

### `POST /api/v1/transactions`

Wajib login (cookie `accessToken`). Endpoint riwayat dan detail dibuat di Tahap 5.

Penjualan:

```json
{
  "requestId": "id-unik-per-isian-form",
  "type": "penjualan",
  "date": "2026-12-07",
  "category": "Kue",
  "description": "opsional",
  "customerName": "opsional",
  "paymentStatus": "lunas",
  "items": [
    { "itemName": "Chiffon", "unit": "loyang", "quantity": 3, "unitPrice": 85000 }
  ]
}
```

Pengeluaran sama, tanpa `customerName` dan `paymentStatus`.

Pembelian bahan:

```json
{
  "requestId": "id-unik-per-isian-form",
  "type": "pembelian-bahan",
  "date": "2026-12-07",
  "category": "Bahan pokok",
  "items": [{ "ingredientId": "id-bahan", "quantity": 5, "unitPrice": 15000 }]
}
```

Response berisi transaksi beserta `items`. Angka desimal dikirim sebagai teks
(`"255000"`), sama seperti endpoint bahan dan produk.

## Validasi

| Field | Aturan |
|---|---|
| `requestId` | Wajib, maksimal 100 karakter |
| `type` | `penjualan`, `pembelian-bahan`, `pengeluaran` |
| `date` | Wajib, `YYYY-MM-DD` |
| `category` | Wajib, maksimal 50 karakter |
| `description` | Opsional, maksimal 500 karakter |
| `paymentStatus` | Wajib untuk penjualan: `lunas` / `menunggu` |
| `items` | 1–50 item |
| `quantity` | Angka lebih dari 0, maksimal 2 desimal |
| `unitPrice` | Angka 0 atau lebih, maksimal 2 desimal |
| `itemName`, `unit` | Wajib untuk penjualan dan pengeluaran |
| `ingredientId` | Wajib untuk pembelian bahan |

Field lain yang dikirim (misalnya `totalAmount` atau `userId`) **diabaikan**.

## Proses penyimpanan dan stok

1. Cari transaksi dengan `userId` + `requestId`.
2. Jika ada, bandingkan isinya (lihat di bawah). Tidak ada yang ditulis.
3. Jika belum ada, buka satu database transaction:
   1. Pembelian: ambil nama dan satuan dari data bahan.
   2. Hitung total dengan `Decimal` (menghindari selisih pecahan).
   3. Simpan transaksi dan item.
   4. Pembelian: tambah stok (`increment`) dan buat `StockMovement` per item.
4. Satu langkah gagal berarti semuanya dibatalkan.

## `requestId`: mencegah simpan ganda

| Kondisi | Hasil |
|---|---|
| `requestId` baru | `201`, disimpan |
| Sama, isi sama | `200`, transaksi lama, stok tidak berubah |
| Sama, isi berbeda | `409` |
| Sama, user berbeda | `201`, transaksi terpisah |
| Beberapa request identik bersamaan | Satu `201`, sisanya `200` |

Untuk request yang datang bersamaan, constraint unik menolak yang kedua
sebelum stok disentuh; service lalu mengembalikan hasil request pertama.

"Isi sama" berarti jenis, tanggal, kategori, keterangan, pelanggan, status
bayar, dan item sama. Urutan item tidak diperhitungkan.

## Perbaikan stok tertimpa

`createStockMovement` sekarang menyerahkan perhitungan ke database:

| Jenis | Operasi |
|---|---|
| `in` | `increment` |
| `out` | `decrement` hanya jika `stock >= quantity`, dalam satu perintah |
| `adjustment` | Mengganti stok dengan angka baru |

Dengan kode lama, 3 test bersamaan gagal; dengan kode baru lulus.

`adjustment` memang berarti "stok sekarang segini". Jika bersamaan dengan
pembelian, yang selesai terakhir menentukan angka akhirnya.

## Error handling

| Status | Penyebab |
|---|---|
| `401` | Belum login atau token kedaluwarsa |
| `442` | Validasi gagal (kode dari middleware `validate` yang ada; standarnya `422`) |
| `404` | Bahan tidak terdaftar |
| `400` | Total melebihi batas, atau stok tidak cukup (endpoint stok) |
| `409` | `requestId` dipakai untuk isi berbeda |
| `429` | Lebih dari 100 request dalam 15 menit |
| `500` | Kesalahan lain |

Perilaku error handler yang sudah ada: JSON rusak atau body di atas 10 KB juga
menghasilkan `500`.

## Hasil pengujian

Node 22.19.0, 7 Desember 2026:

- `npm test`: **49 test lulus**, diulang 5 kali dengan hasil sama.
- `npx tsc --noEmit`: lolos.
- Server asli (`src/server.ts`) dengan database test: 10 request pada koleksi
  sesuai harapan, dijalankan lewat skrip, **bukan lewat aplikasi Postman**.

## Cara menguji

Otomatis, dari `backend/` (lihat dokumen Tahap 3 untuk database test):

```bash
npm test
```

Manual dengan Postman:

1. Jalankan `npm run dev` di `backend/`.
2. Import `postman-collection.json` dari folder ini.
3. Isi variable `password` (minimal 6 karakter). Jangan di-export lalu di-commit.
4. Jalankan request berurutan dari nomor 1. Jika akun sudah ada, lewati nomor 1.

Request ini menulis data ke database development.

## Keterbatasan

- Urutan item tidak disimpan, jadi detail transaksi belum tentu menampilkan
  urutan seperti saat diisi.
- Jika bahan sudah dihapus, kirim ulang pembelian lamanya akan mendapat `409`.
- Frontend belum memakai endpoint ini (Tahap 5 dan 6).
