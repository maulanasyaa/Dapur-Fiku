# Catat Transaksi — Mode Manual

Dokumentasi backend fitur pencatatan transaksi manual DapurFiku.

## Tujuan fitur

Menyimpan transaksi **penjualan**, **pembelian bahan**, dan **pengeluaran** ke
PostgreSQL, lalu menampilkannya di Riwayat Transaksi. Pembelian bahan otomatis
menambah stok bahan baku.

Mode Suara tidak termasuk dalam pekerjaan ini.

## Daftar dokumen

| Dokumen | Isi |
|---|---|
| [01-rancangan-database.md](01-rancangan-database.md) | Keputusan, tabel, relasi, alur simpan |
| [02-implementasi-database.md](02-implementasi-database.md) | Schema, migrasi, test, dan temuan |
| [03-implementasi-backend.md](03-implementasi-backend.md) | Endpoint, validasi, stok, `requestId`, pengujian |
| [postman-collection.json](postman-collection.json) | Koleksi Postman |

## Status tahapan

| Tahap | Status |
|---|---|
| 1. Analisis project | Selesai |
| 2. Perancangan database | Selesai |
| 3. Implementasi database | Selesai |
| 4. Implementasi backend (simpan transaksi) | Selesai, menunggu persetujuan |
| 5. Integrasi riwayat transaksi | Belum |
| 6. Integrasi form manual | Belum |
| 7. Testing dan dokumentasi akhir | Belum |
