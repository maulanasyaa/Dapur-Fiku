# Kontrak API: AI Service ↔ Backend

Kesepakatan antara **AI service** (FastAPI, folder `ai/`, tim Next-Gen AI) dan **backend** (Express, folder `backend/`, tim AI Full-Stack) tentang endpoint, format request/response, dan kode error.

- **Status:** draf, menunggu persetujuan tim Full-Stack
- **Versi kontrak:** 1.0 (model ekstraksi `fiku-extract-v0.2.0`, model intent `fiku-intent-v1.0.0`)
- **Skema lengkap yang bisa dicoba:** `{AI_SERVICE_URL}/docs` (Swagger UI) dan `{AI_SERVICE_URL}/openapi.json`

## 1. Aturan umum

| Aturan | Isi |
|---|---|
| Pemanggil | Hanya backend. Frontend tidak memanggil AI service langsung. |
| Base URL | Env `AI_SERVICE_URL` di backend |
| Format | JSON (`Content-Type: application/json`), UTF-8 |
| Autentikasi | Opsional: header `X-AI-Service-Key` bila `AI_SERVICE_KEY` diset di kedua sisi (lihat §7 poin 3) |
| Timeout | Backend memutus setelah **10 detik** (`TIMEOUT_MS`). AI service wajib menjawab di bawah itu. |
| Nilai kosong | Field yang tidak diketahui bernilai `null`, **bukan** `0` atau `""`. |
| Uang | Rupiah, bilangan bulat, nama field berakhiran `_idr`. |
| Tanggal | `YYYY-MM-DD` |
| Jenis transaksi | AI memakai `penjualan`, `pembelian`, `pengeluaran`. Backend/DB memakai `pembelian-bahan` untuk pembelian. Pemetaan dilakukan di sisi aplikasi (`frontend/src/components/transactions/transactions-form.ts` untuk `/extract`, `toAiTransaction` di `backend/src/services/ai.service.ts` untuk `/summary`). |

## 2. `POST /extract`: teks transaksi → draf transaksi

Dipakai oleh: `extractTransaction` di `backend/src/services/ai.service.ts`, untuk input suara dan input ketik.

**Request**

| Field | Tipe | Wajib | Aturan |
|---|---|---|---|
| `text` | string | ya | Spasi di awal/akhir dibuang. Panjang 1–500 karakter. |

```json
{ "text": "jual nastar 2 jar sama bluder 3 pcs" }
```

**Response 200**

| Field | Tipe | Keterangan |
|---|---|---|
| `transaction_type` | `"penjualan"` \| `"pembelian"` \| `"pengeluaran"` \| `null` | `null` bila kalimat tidak berisi barang, jumlah, satuan, atau harga |
| `item_name` | string \| null | Barang **pertama** (kompatibel dengan klien lama) |
| `quantity` | number \| null | Barang pertama |
| `unit` | string \| null | Barang pertama, sudah dinormalkan (mis. `kilo` → `kg`) |
| `price_idr` | integer \| null | Barang pertama. Nominal yang **disebut** di kalimat, bukan hasil hitung. |
| `missing_fields` | string[] | Field barang pertama yang `null`, dari `transaction_type`, `item_name`, `quantity`, `unit`, `price_idr` |
| `items` | object[] | **Semua** barang dalam kalimat, minimal 1. Tiap elemen: `item_name`, `quantity`, `unit`, `price_idr`, `missing_fields`. Semua barang memakai `transaction_type` yang sama. |
| `type_confidence` | number \| null | 0–1, `null` bila `transaction_type` null |
| `text`, `normalized_text` | string | Teks asli dan teks setelah preprocessing |
| `model_name`, `model_version`, `data_origin` | string | Informasi model, untuk log |

```json
{
  "text": "jual nastar 2 jar sama bluder 3 pcs",
  "normalized_text": "jual nastar 2 jar sama bluder 3 pcs",
  "transaction_type": "penjualan",
  "item_name": "nastar",
  "quantity": 2,
  "unit": "jar",
  "price_idr": null,
  "items": [
    {"item_name": "nastar", "quantity": 2, "unit": "jar", "price_idr": null, "missing_fields": ["price_idr"]},
    {"item_name": "bluder", "quantity": 3, "unit": "pcs", "price_idr": null, "missing_fields": ["price_idr"]}
  ],
  "type_confidence": 0.9994,
  "missing_fields": ["price_idr"],
  "model_name": "crf",
  "model_version": "fiku-extract-v0.2.0",
  "data_origin": "extracted_from_user_text"
}
```

Field yang dibaca frontend: `transaction_type`, `item_name`, `quantity`, `unit`, `price_idr`, `items` (`ExtractResult` di `transactions-form.ts`).

**Error**

| Dari AI service | Penyebab | Diteruskan backend sebagai |
|---|---|---|
| 422 | `text` tidak ada, kosong, atau lebih dari 500 karakter | 422 "Teks tidak valid untuk diproses AI" |
| 503 | Artefak model belum ada | 503 "Model AI belum tersedia. Jalankan training terlebih dahulu." |
| Status lain ≥ 400 | Error tak terduga | 502 "Layanan AI sedang bermasalah" |
| Tidak menjawab dalam 10 detik | Timeout | 504 "Layanan AI tidak merespons" |
| Koneksi gagal | Service mati / URL salah | 502 "Tidak dapat terhubung ke layanan AI" |

## 3. `POST /predict`: pertanyaan → intent (fitur Tanya)

Dipakai oleh: `askAssistant` / `answerQuestion` di `backend/src/services/ai.service.ts`, ditampilkan di `TanyaDialog.tsx`.

**Request**

| Field | Tipe | Wajib | Aturan |
|---|---|---|---|
| `text` | string | ya | Minimal 1 karakter |

```json
{ "text": "berapa hpp klappertart" }
```

**Response 200**

| Field | Tipe | Keterangan |
|---|---|---|
| `intent` | string | Salah satu dari `catat_pembelian`, `catat_penjualan`, `tanya_hpp`, `tanya_resep`, `tanya_riwayat`, `lain_lain` |
| `confidence` | number | 0–1 |
| `menu` | object \| null | Menu yang dikenali: `menu_id`, `menu_name`, `score`, `sales_unit`, `catalog_selling_price_idr` |
| `hpp` | object | Hanya untuk `tanya_hpp` dan menu dikenali: `hpp_per_sales_unit_idr`, `total_production_cost_batch_idr`, `batch_yield_qty`, `sales_unit`, `catalog_selling_price_idr`, `gross_profit_per_unit_idr`, `gross_margin_pct` (0–1), `trace` |
| `recipe` | object | Hanya untuk `tanya_resep` dan menu dikenali: `menu_name`, `items[]` (`material_name`, `quantity_per_batch`, `unit`, `cost_per_unit_idr`, `ingredient_cost_per_batch_idr`) |
| `draft` | object | Hanya untuk `catat_*`: draf transaksi sederhana |
| `missing_fields`, `message` | string[], string | Untuk `tanya_hpp`/`tanya_resep` bila menu tidak dikenali |
| `text`, `normalized_text`, `model_name`, `model_type`, `model_version`, `data_origin` | string | Informasi tambahan |

Catatan: untuk `tanya_hpp` dan `tanya_resep`, backend **mengganti** `menu`, `hpp`, dan `recipe` dengan data produk dan resep asli dari database (`resolveMenuFromDb`). Nilai dari AI service (data sintetis) hanya dipakai bila menu tidak ditemukan di database. Karena itu nama field `hpp` dan `recipe` di atas harus tetap sama di kedua sisi.

**Error**

| Dari AI service | Penyebab | Diteruskan backend sebagai |
|---|---|---|
| 422 | `text` tidak ada atau kosong | 422 "Pertanyaan tidak valid" |
| 503 | (dicadangkan) model intent belum tersedia. Saat ini service memakai aturan cadangan dan tidak mengirim 503. | 503 "Model AI belum tersedia" |
| Lainnya | Sama dengan `/extract` | 502 / 504 |

## 4. `POST /summary`: transaksi → narasi ringkasan (Gen AI)

Dipakai oleh: `summarizeTransactions` di `backend/src/services/ai.service.ts`, ditampilkan di `SummaryDialog.tsx`.

**Request**

| Field | Tipe | Wajib | Aturan |
|---|---|---|---|
| `period_label` | string \| null | tidak | Maksimal 100 karakter, mis. `"Oktober 2026"` |
| `transactions` | object[] | ya | 1–5.000 elemen |
| `transactions[].transaction_type` | `"penjualan"` \| `"pembelian"` \| `"pengeluaran"` | ya | `pembelian-bahan` harus dipetakan ke `pembelian` |
| `transactions[].item_name` | string \| null | tidak | Maksimal 200 karakter |
| `transactions[].quantity` | number \| null | tidak | ≥ 0 |
| `transactions[].unit` | string \| null | tidak | Maksimal 50 karakter |
| `transactions[].price_idr` | integer \| null | tidak | ≥ 0, **bilangan bulat** |
| `transactions[].date` | string \| null | tidak | `YYYY-MM-DD` |

```json
{
  "period_label": "Oktober 2026",
  "transactions": [
    {"transaction_type": "penjualan", "item_name": "nastar", "quantity": 2, "unit": "jar", "price_idr": 200000, "date": "2026-10-01"},
    {"transaction_type": "pengeluaran", "price_idr": 150000, "date": "2026-10-05"}
  ]
}
```

Backend tidak memanggil `/summary` bila tidak ada transaksi di periode itu. Backend langsung menjawab `source: "empty"`.

**Response 200** (selalu 200 bila request valid, termasuk saat Gemini gagal)

| Field | Tipe | Keterangan |
|---|---|---|
| `summary` | string | Narasi yang ditampilkan ke user |
| `source` | `"gemini"` \| `"template"` | Asal narasi |
| `model` | string \| null | Nama model Gemini, `null` bila template |
| `fallback_reason` | string \| null | `null` bila `source` = `gemini`. Selain itu salah satu dari: `no_api_key`, `timeout`, `quota_exceeded`, `api_error`, `blocked`, `empty_response`, `incomplete_response`, `unverified_numbers` |
| `facts` | object | Angka hasil hitung deterministik yang dipakai narasi |
| `prompt` | string | Teks FAKTA yang dikirim ke Gemini. Disimpan backend ke `GenAiHistory`. |
| `llm_output` | string \| null | Jawaban mentah Gemini. Disimpan backend ke `GenAiHistory`. |
| `generated_at` | string | Waktu ISO 8601 (UTC) |

Backend menambahkan `metrics` (dihitung dari database) sebelum dikirim ke frontend. Angka yang ditampilkan di layar berasal dari `metrics`, bukan dari AI.

**Error**

| Dari AI service | Penyebab | Diteruskan backend sebagai |
|---|---|---|
| 422 | Skema transaksi tidak valid (mis. `transaction_type` tidak dikenal, `price_idr` negatif atau pecahan) | 422 "Data transaksi tidak valid untuk AI: …" |
| Lainnya | Sama dengan `/extract` | 502 / 504 |

Kegagalan Gemini **bukan** error HTTP. Kegagalan itu muncul sebagai `source: "template"` dengan `fallback_reason`.

## 5. Endpoint lain

`GET /health`, `GET /menus`, `GET /hpp/{menu_id}`, dan `GET /recipe/{menu_id}` tersedia untuk pengecekan dan demo. Backend belum memakainya, jadi endpoint ini tidak termasuk kontrak dan boleh berubah. `GET /health` disarankan dipakai untuk mengecek service setelah deploy.

## 6. Aturan perubahan

| Jenis perubahan | Prosedur |
|---|---|
| Menambah field baru di response | Boleh langsung. Klien wajib mengabaikan field yang tidak dikenal. |
| Menambah endpoint baru | Boleh langsung, lalu tambahkan ke dokumen ini. |
| Mengganti nama, menghapus, atau mengubah tipe field yang ada | Lewat PR yang di-review minimal satu anggota tim Full-Stack, dan versi kontrak dinaikkan. |
| Mengubah kode error atau batas input (mis. 500 karakter) | Sama dengan di atas. |
| Mengubah timeout backend (`TIMEOUT_MS`) | Lewat PR yang di-review tim Next-Gen AI, karena timeout Gemini (`ai/src/genai/gemini.py`) diatur agar tetap di bawahnya. |

## 7. Hal terbuka yang perlu disepakati

1. **`price_idr` pecahan di `/summary`.** Kolom `totalAmount` di database bertipe `Decimal(12,2)`, sedangkan `/summary` hanya menerima bilangan bulat. Transaksi dengan nilai sen (mis. `15000.50`) membuat seluruh request ditolak 422. **Keputusan: backend membulatkan ke rupiah penuh sebelum mengirim (`Math.round(totalAmount)`)** — AI service tetap menerima integer (versi kontrak tidak berubah). Alasan: angka yang ditampilkan dihitung backend; pecahan sen tidak bermakna untuk narasi ringkasan.
2. **`/predict` tidak membatasi panjang teks.** **Keputusan: samakan dengan `/extract` menjadi maksimal 500 karakter** (`StringConstraints(max_length=500)`), seperti yang sudah berlaku.
3. **Autentikasi antar-service.** **Keputusan: shared secret via header `X-AI-Service-Key`**, opsional. Bila `AI_SERVICE_KEY` diset di backend dan AI service, header wajib cocok untuk `/extract`, `/predict`, `/summary` (401 bila salah). Jika tidak diset, service tetap terbuka untuk dev/demo. Untuk produksi, wajib diset. `/health` tetap terbuka.

## 8. Persetujuan

| Pihak | Nama | Tanggal | Status |
|---|---|---|---|
| Next-Gen AI | Mohamad Ikhsan Haidar |13/12/2026 |Approved |
| Next-Gen AI | Fadly |13/12/2026 |Approved |
| AI Full-Stack | Maulana Syarip Abdurahman |13/12/2026 |Approved |
| AI Full-Stack | Putri Fathonah |13/12/2026 |Approved |
