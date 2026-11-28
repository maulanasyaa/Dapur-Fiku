# Perbandingan Model Ekstraksi Transaksi

Generated: 2026-11-28T08:48:48.069034+00:00  
Model version: `fiku-extract-v0.1.0`

## Dataset

Kalimat sintetis bergaya hasil Speech-to-Text, dibangun dari tabel `Pembelian_Bahan`, `Pengeluaran`, dan `Penjualan_Detail` (dataset tim Data Science, berlabel DUMMY). Label BIO per token: `ITEM`, `QTY`, `UNIT`, `PRICE`; jenis transaksi diklasifikasi terpisah.

| Split | Kalimat |
|---|---:|
| train | 1554 |
| val | 248 |
| test | 338 |

Pencegahan data leakage: split per record transaksi (record yang sama tidak muncul di dua split), template E11, E12, P14, P15, S12, S13 hanya muncul di val/test dan E08, E09, P11, P12, S10, S11 hanya di test, sehingga pemilihan model dan evaluasi akhir mengukur kemampuan pada pola kalimat baru.

Augmentasi (hanya train): 526 salinan kalimat dengan frasa konteks acak (mis. "di pasar", "buat stok") disisipkan di batas antar-span.

## Tuning hyperparameter (exact match di validasi)

| Model | Konfigurasi | Val exact match | Val micro F1 |
|---|---|---:|---:|
| crf | c1=0.0,c2=0.01 | 0.9637 | 0.9916 |
| crf | c1=0.0,c2=0.1 | 0.9556 | 0.9892 |
| crf | c1=0.0,c2=0.5 | 0.9395 | 0.9864 |
| crf | c1=0.05,c2=0.01 | 0.8952 | 0.9761 |
| crf | c1=0.05,c2=0.1 | 0.9476 | 0.9873 |
| crf | c1=0.05,c2=0.5 | 0.9395 | 0.9864 |
| crf | c1=0.2,c2=0.01 | 0.8710 | 0.9690 |
| crf | c1=0.2,c2=0.1 | 0.9073 | 0.9780 |
| crf | c1=0.2,c2=0.5 | 0.9315 | 0.9841 |
| token_logreg | C=0.3 | 0.9315 | 0.9855 |
| token_logreg | C=1.0 | 0.9274 | 0.9831 |
| token_logreg | C=3.0 | 0.9355 | 0.9841 |
| token_logreg | C=10.0 | 0.9315 | 0.9841 |

## Hasil di data test

Metrik level field (micro, gabungan 5 field). Exact match = semua field satu kalimat benar, termasuk field yang memang harus kosong.

| Model | Precision | Recall | F1 | Exact match | Exact match (pola baru) |
|---|---:|---:|---:|---:|---:|
| crf | 0.9917 | 0.9876 | 0.9897 | 0.9527 | 0.8511 |
| token_logreg | 0.9883 | 0.9849 | 0.9866 | 0.9408 | 0.8298 |
| crf (tanpa augmentasi) | 0.9917 | 0.9876 | 0.9897 | 0.9527 | 0.8298 |
| baseline_regex | 0.6600 | 0.3847 | 0.4861 | 0.0178 | 0.0000 |

"Pola baru" = 47 kalimat test dari template yang tidak pernah dilihat saat training maupun tuning.

### Per field (crf)

| Field | Precision | Recall | F1 | Support |
|---|---:|---:|---:|---:|
| transaction_type | 0.9822 | 0.9822 | 0.9822 | 338 |
| item_name | 0.9819 | 0.9645 | 0.9731 | 338 |
| quantity | 1.0000 | 1.0000 | 1.0000 | 255 |
| unit | 1.0000 | 1.0000 | 1.0000 | 244 |
| price_idr | 1.0000 | 1.0000 | 1.0000 | 278 |

## Pemilihan model

Terpilih: **crf** (c1=0.0,c2=0.01), berdasarkan exact match tertinggi di data validasi (tie-break: micro F1). Data test hanya dipakai untuk laporan akhir.

CRF memodelkan transisi antar-label (mis. `B-PRICE` lalu `I-PRICE`), sehingga span multi-token seperti "dua puluh lima ribu" atau "tepung terigu" lebih konsisten dibanding LogReg yang mengklasifikasi tiap token secara terpisah.

Baseline regex/aturan (`serving/predictor.py`) hanya sebagai pembanding: tidak mengenal jenis `pengeluaran` dan hanya mengenali nama barang dari katalog menu.

## Contoh kesalahan (test)

| Teks | Field salah (gold → prediksi) |
|---|---|
| oke kulakan tape singkong satu kilogram habis delapan belas ribu dua ratus hari ini | item_name: 'tape singkong' → 'kulakan tape singkong' |
| hari ini biaya alat tulis bulan ini 24 ribu | item_name: 'alat tulis' → 'alat tulis bulan' |
| eh beli materai 24 ribu ya | transaction_type: 'pengeluaran' → 'pembelian' |
| isi tagihan air rp 57.000 kemarin | item_name: 'tagihan air' → None |
| biaya air galon bulan ini 57 k | transaction_type: 'pengeluaran' → 'pembelian'; item_name: 'air galon' → None |
| hari ini bayar tagihan tagihan air rp 57.000 tadi | item_name: 'tagihan air' → 'tagihan tagihan air' |
| hari ini 57 k buat air galon tadi | transaction_type: 'pengeluaran' → 'pembelian' |
| catat ya beli tagihan air 57 ribu | transaction_type: 'pengeluaran' → 'pembelian' |
| tolong keluar 57.000 buat pdam | item_name: 'pdam' → None |
| biaya plastik kemasan bulan ini 219000 kemarin | item_name: 'plastik kemasan' → None |

## Keterbatasan

- Data latih sintetis dari template; performa pada ucapan asli pemilik perlu diuji ulang.
- Satu kalimat = satu transaksi/satu barang. Kalimat berisi beberapa barang hanya diambil barang pertama.
- Harga yang diekstrak adalah nominal yang disebut di kalimat (biasanya total), bukan hasil hitungan.
