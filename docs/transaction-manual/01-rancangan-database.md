# Tahap 2 — Rancangan Database

## Istilah

- **PK (primary key):** identitas unik tiap baris.
- **FK (foreign key):** kolom yang menunjuk ke baris di tabel lain.
- **Nullable:** boleh kosong (`NULL`).
- **Constraint:** aturan yang dijaga langsung oleh database.

## Keputusan yang disepakati

| Kode | Keputusan |
|---|---|
| K1 | Pembelian bahan selalu menambah stok. `autoStockEnabled` dikerjakan terpisah |
| K2–K4 | Bahan dipilih dari database (`ingredientId`), harus sudah terdaftar, memakai satuan bahan tanpa konversi |
| K5 | Harga beli tidak mengubah harga bahan atau HPP |
| K6 | Penjualan dan pengeluaran tidak mengubah stok |
| K7 | `paymentStatus` kosong untuk non-penjualan; total dihitung backend |
| K8 | Edit dan Hapus dikerjakan terpisah |
| K9 | Frontend boleh disesuaikan untuk integrasi tanpa mengubah desain |
| K10 | Test memakai Vitest/Supertest dengan database terpisah |
| P1 | Bahan boleh dihapus; nama dan satuan tetap ada di riwayat |
| P2 | Tipe waktu mengikuti ERD tanpa menggeser tanggal |
| P3 | Tanggal `StockMovement` sama dengan tanggal transaksi |
| P4 | `requestId` unik per user untuk mencegah simpan ganda |

## Tabel `Transaction`

| Kolom | Tipe | Nullable | Default | Keterangan |
|---|---|---|---|---|
| `id` | TEXT | tidak | `uuid()` | PK |
| `userId` | TEXT | tidak | - | FK ke `User` |
| `requestId` | TEXT | ya | - | Unik bersama `userId` |
| `type` | TEXT | tidak | - | `penjualan`, `pembelian-bahan`, `pengeluaran` |
| `date` | DATE | tidak | - | Tanggal tanpa jam |
| `category` | TEXT | tidak | - | |
| `description` | TEXT | ya | - | |
| `customerName` | TEXT | ya | - | Hanya penjualan |
| `paymentStatus` | TEXT | ya | - | `lunas` / `menunggu` untuk penjualan |
| `source` | TEXT | tidak | `manual` | |
| `totalAmount` | DECIMAL(12,2) | tidak | - | Dihitung backend |
| `createdAt` | TIMESTAMPTZ(3) | tidak | `now()` | |
| `updatedAt` | TIMESTAMPTZ(3) | tidak | otomatis | |

## Tabel `TransactionItem`

| Kolom | Tipe | Nullable | Keterangan |
|---|---|---|---|
| `id` | TEXT | tidak | PK |
| `transactionId` | TEXT | tidak | FK ke `Transaction` |
| `ingredientId` | TEXT | ya | FK ke `Ingredient`, wajib saat membuat pembelian bahan |
| `itemName` | TEXT | tidak | Disalin, jadi tetap ada walau bahan dihapus |
| `quantity` | DECIMAL(12,2) | tidak | |
| `unit` | TEXT | tidak | Disalin seperti `itemName` |
| `unitPrice` | DECIMAL(12,2) | tidak | |

## Aturan per jenis transaksi

Dicek oleh Zod di Tahap 4, bukan oleh constraint database.

| Field | Penjualan | Pembelian bahan | Pengeluaran |
|---|---|---|---|
| `paymentStatus` | wajib | `NULL` | `NULL` |
| `customerName` | opsional | `NULL` | `NULL` |
| `ingredientId` | `NULL` | wajib | `NULL` |
| `itemName`, `unit` | dari form | dari data bahan | dari form |

Aturan angka: item 1–50, `quantity` lebih dari 0, `unitPrice` 0 atau lebih,
maksimal 2 desimal.

## Relasi

```
User ──1:N── Transaction ──1:N── TransactionItem ──1:0..1── StockMovement
                                        │ N:0..1                 │ N:1
                                        └────── Ingredient ──────┘
```

`Product` belum berelasi dengan transaksi; nama produk disimpan sebagai teks.

| Relasi | Jika induk dihapus |
|---|---|
| `User` → `Transaction` | Ditolak (`Restrict`) |
| `Transaction` → `TransactionItem` | Item ikut terhapus (`Cascade`) |
| `Ingredient` → `TransactionItem` | `ingredientId` menjadi `NULL` (`SetNull`) |
| `TransactionItem` → `StockMovement` | `transactionItemId` menjadi `NULL` (`SetNull`) |

## Alur penyimpanan (diterapkan di Tahap 4)

1. `userId` diambil dari token login.
2. Validasi sesuai jenis transaksi.
3. Buka database transaction (semua berhasil atau semua batal).
4. Pembelian bahan: ambil data bahan; batalkan jika ada yang tidak terdaftar.
5. Hitung total dari `quantity × unitPrice`.
6. Simpan `Transaction` beserta item.
7. Pembelian bahan: tambah stok dengan `increment` dan buat `StockMovement`
   jenis `in` berisi `transactionItemId` dan tanggal transaksi.
8. Kirim response `201`.

## Contoh data

Beli tepung 5 kg @15.000 dan mentega 2 kg @65.000.

| Transaction | type | paymentStatus | totalAmount |
|---|---|---|---|
| T1 | pembelian-bahan | NULL | 205000 |

| TransactionItem | transactionId | itemName | quantity | unit |
|---|---|---|---|---|
| I1 | T1 | Tepung terigu | 5 | kg |
| I2 | T1 | Mentega | 2 | kg |

| StockMovement | type | quantity | transactionItemId |
|---|---|---|---|
| M1 | in | 5 | I1 |
| M2 | in | 2 | I2 |
