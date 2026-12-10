# Perbandingan Model Ekstraksi Transaksi

Generated: 2026-11-29T02:58:09.824386+00:00  
Model version: `fiku-extract-v0.2.0`

## Dataset

Kalimat sintetis bergaya hasil Speech-to-Text, dibangun dari tabel `Pembelian_Bahan` dan `Penjualan_Detail` (zip dataset tim Data Science) serta `Pengeluaran` dari `data/Pengeluaran.csv` (kiriman terbaru tim Data Science); semuanya berlabel DUMMY. Label BIO per token: `ITEM`, `QTY`, `UNIT`, `PRICE`; jenis transaksi diklasifikasi terpisah.

| Split | Kalimat |
|---|---:|
| train | 2022 |
| val | 306 |
| test | 410 |

Pencegahan data leakage: split per record transaksi (record yang sama tidak muncul di dua split), template E11, E12, P14, P15, S12, S13 hanya muncul di val/test dan E08, E09, P11, P12, S10, S11 hanya di test, sehingga pemilihan model dan evaluasi akhir mengukur kemampuan pada pola kalimat baru.

Augmentasi (hanya train): 682 salinan kalimat dengan frasa konteks acak (mis. "di pasar", "buat stok") disisipkan di batas antar-span.

## Tuning hyperparameter (exact match di validasi)

| Model | Konfigurasi | Val exact match | Val micro F1 |
|---|---|---:|---:|
| crf | c1=0.0,c2=0.01 | 0.9608 | 0.9901 |
| crf | c1=0.0,c2=0.1 | 0.9608 | 0.9901 |
| crf | c1=0.0,c2=0.5 | 0.9608 | 0.9901 |
| crf | c1=0.05,c2=0.01 | 0.9150 | 0.9787 |
| crf | c1=0.05,c2=0.1 | 0.9542 | 0.9885 |
| crf | c1=0.05,c2=0.5 | 0.9608 | 0.9901 |
| crf | c1=0.2,c2=0.01 | 0.9118 | 0.9778 |
| crf | c1=0.2,c2=0.1 | 0.9346 | 0.9836 |
| crf | c1=0.2,c2=0.5 | 0.9412 | 0.9852 |
| token_logreg | C=0.3 | 0.9608 | 0.9901 |
| token_logreg | C=1.0 | 0.9608 | 0.9901 |
| token_logreg | C=3.0 | 0.9575 | 0.9893 |
| token_logreg | C=10.0 | 0.9575 | 0.9893 |

## Hasil di data test

Metrik level field (micro, gabungan 5 field). Exact match = semua field satu kalimat benar, termasuk field yang memang harus kosong.

| Model | Precision | Recall | F1 | Exact match | Exact match (pola baru) |
|---|---:|---:|---:|---:|---:|
| crf | 0.9891 | 0.9880 | 0.9885 | 0.9512 | 0.7164 |
| token_logreg | 0.9927 | 0.9898 | 0.9913 | 0.9585 | 0.8060 |
| crf (tanpa augmentasi) | 0.9891 | 0.9861 | 0.9876 | 0.9439 | 0.6716 |
| baseline_regex | 0.6153 | 0.3488 | 0.4452 | 0.0195 | 0.0000 |

"Pola baru" = 67 kalimat test dari template yang tidak pernah dilihat saat training maupun tuning.

### Per field (crf)

| Field | Precision | Recall | F1 | Support |
|---|---:|---:|---:|---:|
| transaction_type | 1.0000 | 1.0000 | 1.0000 | 410 |
| item_name | 0.9559 | 0.9512 | 0.9535 | 410 |
| quantity | 1.0000 | 1.0000 | 1.0000 | 252 |
| unit | 1.0000 | 1.0000 | 1.0000 | 243 |
| price_idr | 1.0000 | 1.0000 | 1.0000 | 345 |

## Pemilihan model

Terpilih: **crf** (c1=0.0,c2=0.01), berdasarkan exact match tertinggi di data validasi (tie-break: micro F1). Data test hanya dipakai untuk laporan akhir.

Catatan: di validasi, crf seri dengan token_logreg (exact match dan micro F1 sama persis). Pada seri penuh, kandidat pertama dalam urutan pencarian (crf) dipertahankan; data test tidak dipakai untuk memecah seri.

CRF memodelkan transisi antar-label (mis. `B-PRICE` lalu `I-PRICE`), sehingga span multi-token seperti "dua puluh lima ribu" atau "tepung terigu" lebih konsisten dibanding LogReg yang mengklasifikasi tiap token secara terpisah.

Baseline regex/aturan (`serving/predictor.py`) hanya sebagai pembanding: tidak mengenal jenis `pengeluaran` dan hanya mengenali nama barang dari katalog menu.

## Contoh kesalahan (test)

| Teks | Field salah (gold → prediksi) |
|---|---|
| eh kulakan whipping cream 1 ltr habis seratus dua puluh dua ribu dua ratus kemarin | item_name: 'whipping cream' → 'kulakan whipping cream' |
| eh kulakan jahe tiga kilo habis rp 185.100 ya | item_name: 'jahe' → 'kulakan jahe' |
| hari ini bayar tagihan sabun cuci rp 65.000 kemarin | item_name: 'sabun cuci' → 'tagihan sabun cuci' |
| biaya sarung tangan plastik bulan ini 65 rb tadi | item_name: 'sarung tangan plastik' → 'sarung tangan plastik bulan' |
| tolong biaya tabung lpg bulan ini 23 rb ya | item_name: 'tabung lpg' → None |
| tolong biaya ongkir kurir bulan ini 60.000 | item_name: 'ongkir kurir' → 'ongkir kurir bulan' |
| catat ya biaya ongkir kurir bulan ini 44 ribu ya | item_name: 'ongkir kurir' → 'ongkir kurir bulan' |
| catat ya biaya ongkir bulan ini 77 ribu tadi | item_name: 'ongkir' → 'ongkir bulan' |
| biaya ongkos kirim bulan ini 80.500 kemarin | item_name: 'ongkos kirim' → 'ongkos kirim bulan' |
| biaya ongkir bulan ini 51.000 ya | item_name: 'ongkir' → 'ongkir bulan' |

## Keterbatasan

- Data latih sintetis dari template; performa pada ucapan asli pemilik perlu diuji ulang.
- Satu kalimat = satu transaksi/satu barang. Kalimat berisi beberapa barang hanya diambil barang pertama.
- Harga yang diekstrak adalah nominal yang disebut di kalimat (biasanya total), bukan hasil hitungan.
