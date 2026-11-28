# Model Comparison Report

Generated: local-training-run

Dataset: `intent_dataset_synthetic.csv` (563 rows, synthetic from templates + `dataset-dapur-fiku.zip` menu/bahan terms)

## Results

| Model | Type | Accuracy | Macro F1 | Weighted F1 | Notes |
|---|---|---:|---:|---:|---|
| tfidf_linear_svc | sklearn | 0.9912 | 0.9917 | 0.9912 | **selected** - paling stabil & ringan |
| tfidf_logreg | sklearn | 0.9823 | 0.9830 | 0.9823 | baseline probabilistik |
| tfidf_complement_nb | sklearn | 0.9735 | 0.9744 | 0.9734 | cepat, performa sedikit di bawah SVC |
| keras_small_text_gru | tensorflow_keras | TBD (run with TF extra) | TBD | TBD | opsi pembanding + kandidat export TFJS |

## Selection

Selected: **tfidf_linear_svc** (rule: max macro F1, then accuracy).

Alasan: akurasi/F1 tertinggi pada test split sintetis, latency rendah, ukuran artifact kecil, mudah di-serve di FastAPI. Model Keras disiapkan sebagai pembanding tugas dan jalur ekspor TFJS, tetapi belum dieksekusi di run awal ini karena environment TF berat di laptop (i3-10110U, tanpa CUDA).

## Catatan penting

- Data latih **synthetic** (bukan transaksi/ucapan nyata pemilik). Jangan klaim akurasi ini sebagai performa produksi.
- Model AI **tidak menghitung HPP**. HPP dihitung deterministik dari `Resep_Detail + Master_Bahan + komponen biaya` melalui rule engine.
- Untuk memenuhi checklist Gen AI: cantumkan sumber data, jelaskan preprocessing, dan laporkan ulang metrik setelah training Keras dijalankan.
