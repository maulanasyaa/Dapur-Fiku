import os, time
from dotenv import load_dotenv
load_dotenv("/tmp/dapur-fiku-review/ai/.env")
from src.genai.gemini import GeminiClient
key = os.environ.get("GEMINI_API_KEY","").strip()
sys = "Kamu peringkas laporan keuangan dapur dalam 2 kalimat, angka sesuai fakta."
usr = "Periode 9-10 Desember 2026. Penjualan Rp550.000 (4 transaksi), pembelian bahan Rp1.445.000 (9), pengeluaran operasional Rp150.000 (2). Selisih -Rp1.045.000."
for m in ["gemini-flash-lite-latest","gemini-2.5-flash-lite","gemini-3.1-flash-lite","gemini-3.8-flash-lite","gemini-3.5-flash-lite"]:
    t0=time.time()
    try:
        out = GeminiClient(key, model=m).generate(sys,[{"role":"user","parts":[{"text":usr}]}], max_output_tokens=1024)
        print(f"{m}: SUKSES {time.time()-t0:.2f}s -> {out[:55]!r}")
    except Exception as e:
        print(f"{m}: {getattr(e,'reason',type(e).__name__)} {time.time()-t0:.2f}s {getattr(e,'detail','')[:50]}")
