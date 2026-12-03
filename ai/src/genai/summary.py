"""Narasi ringkasan penjualan & pengeluaran.

Pembagian tugas:
- Angka (total, selisih, produk terlaris) dihitung deterministik di sini.
- Gemini hanya merangkai FAKTA menjadi narasi.
- Setiap angka di narasi Gemini dicek ke FAKTA; bila ada angka asing,
  narasi ditolak dan diganti ringkasan template. Template juga dipakai
  saat API key tidak ada, timeout, kuota habis, atau respons kosong.
"""
from __future__ import annotations

import logging
import re
from collections import defaultdict
from datetime import date, datetime, timezone

from ..extraction.parse import number_token
from .gemini import GeminiClient, GeminiError

logger = logging.getLogger("fiku.genai")

TX_TYPES = ("penjualan", "pembelian", "pengeluaran")
TX_LABEL = {"penjualan": "penjualan", "pembelian": "pembelian bahan", "pengeluaran": "pengeluaran operasional"}
MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
          "Agustus", "September", "Oktober", "November", "Desember"]
TOP_N = 3

SYSTEM_INSTRUCTION = """Kamu asisten pembukuan untuk Dapur Fiku, usaha kue dan minuman rumahan.
Tulis ringkasan singkat untuk pemilik usaha berdasarkan FAKTA yang diberikan.

Aturan wajib:
1. Gunakan HANYA angka yang tertulis di FAKTA dan tulis formatnya persis sama (contoh: Rp1.250.000). Jangan menghitung angka baru: tidak ada persentase, rata-rata, pembulatan, atau perbandingan dengan periode lain.
2. Jangan menyebut produk, bahan, pelanggan, atau kejadian yang tidak ada di FAKTA.
3. Bahasa Indonesia yang ramah dan sopan, sapa pemilik dengan "Bu". Satu paragraf, 3 sampai 5 kalimat, tanpa markdown, tanpa daftar.
4. Jika ada transaksi tanpa harga, ingatkan untuk melengkapinya.
5. Boleh memberi satu saran singkat tanpa angka yang langsung berkaitan dengan FAKTA."""

FEW_SHOT_FACTS = """Periode: 1 Oktober 2026 sampai 7 Oktober 2026
Total penjualan: Rp850.000 (14 transaksi)
Total pembelian bahan: Rp320.000 (3 transaksi)
Total pengeluaran operasional: Rp75.000 (2 transaksi)
Selisih penjualan dikurangi pembelian dan pengeluaran: Rp455.000
Produk dengan penjualan tertinggi:
1. nastar: Rp400.000 (4 jar)
2. klappertart: Rp255.000 (15 cup)
Biaya terbesar:
1. butter (pembelian bahan): Rp130.000
Transaksi tanpa harga (belum dihitung di total): 1"""

FEW_SHOT_ANSWER = (
    "Bu, selama 1 Oktober 2026 sampai 7 Oktober 2026 penjualan Dapur Fiku mencapai Rp850.000 dari 14 transaksi, "
    "dengan nastar sebagai produk teratas sebesar Rp400.000. Pembelian bahan tercatat Rp320.000 dan pengeluaran "
    "operasional Rp75.000, sehingga selisihnya Rp455.000. Biaya terbesar ada di butter senilai Rp130.000. "
    "Masih ada 1 transaksi tanpa harga, mohon dilengkapi agar ringkasannya akurat."
)


def rupiah(n: int) -> str:
    s = f"Rp{abs(int(n)):,}".replace(",", ".")
    return f"-{s}" if n < 0 else s


def _fmt_date(d: date) -> str:
    return f"{d.day} {MONTHS[d.month - 1]} {d.year}"


def _fmt_qty(q: float) -> str:
    return str(int(q)) if float(q).is_integer() else str(round(q, 2)).replace(".", ",")


def _key(name: str | None) -> str | None:
    return " ".join(name.lower().split()) if name and name.strip() else None


def compute_facts(transactions: list[dict], period_label: str | None = None) -> dict:
    totals = dict.fromkeys(TX_TYPES, 0)
    counts = dict.fromkeys(TX_TYPES, 0)
    unpriced = 0
    products: dict[str, dict] = defaultdict(lambda: {"total_idr": 0, "quantity": 0.0, "units": set(), "transaksi": 0})
    costs: dict[tuple, int] = defaultdict(int)

    for t in transactions:
        tx = t["transaction_type"]
        counts[tx] += 1
        price = t.get("price_idr")
        if price is None:
            unpriced += 1
            continue
        totals[tx] += price
        name = _key(t.get("item_name"))
        if not name:
            continue
        if tx == "penjualan":
            p = products[name]
            p["total_idr"] += price
            p["transaksi"] += 1
            if t.get("quantity") is not None:
                p["quantity"] += t["quantity"]
                p["units"].add(t.get("unit"))
        else:
            costs[(name, tx)] += price

    top_products = []
    for name, p in sorted(products.items(), key=lambda kv: -kv[1]["total_idr"])[:TOP_N]:
        single_unit = len(p["units"]) == 1 and None not in p["units"]
        top_products.append({
            "item_name": name, "total_idr": p["total_idr"], "jumlah_transaksi": p["transaksi"],
            # Jumlah hanya dilaporkan bila satuannya seragam (tidak menjumlah jar + pcs).
            "quantity": p["quantity"] if single_unit and p["quantity"] else None,
            "unit": next(iter(p["units"])) if single_unit else None,
        })
    top_costs = [
        {"item_name": name, "transaction_type": tx, "total_idr": total}
        for (name, tx), total in sorted(costs.items(), key=lambda kv: -kv[1])[:TOP_N]
    ]
    dates = sorted(t["date"] for t in transactions if t.get("date"))
    return {
        "period": {
            "label": period_label,
            "start": dates[0].isoformat() if dates else None,
            "end": dates[-1].isoformat() if dates else None,
        },
        "total_penjualan_idr": totals["penjualan"],
        "total_pembelian_idr": totals["pembelian"],
        "total_pengeluaran_idr": totals["pengeluaran"],
        "selisih_idr": totals["penjualan"] - totals["pembelian"] - totals["pengeluaran"],
        "jumlah_transaksi": counts,
        "transaksi_tanpa_harga": unpriced,
        "produk_terlaris": top_products,
        "biaya_terbesar": top_costs,
    }


def _period_text(facts: dict) -> str:
    p = facts["period"]
    span = None
    if p["start"]:
        start, end = date.fromisoformat(p["start"]), date.fromisoformat(p["end"])
        span = _fmt_date(start) if start == end else f"{_fmt_date(start)} sampai {_fmt_date(end)}"
    if p["label"] and span:
        return f"{p['label']} ({span})"
    return p["label"] or span or "periode ini"


def render_facts(facts: dict) -> str:
    """Teks FAKTA yang dikirim ke Gemini, sekaligus acuan pengecekan angka."""
    c = facts["jumlah_transaksi"]
    lines = [
        f"Periode: {_period_text(facts)}",
        f"Total penjualan: {rupiah(facts['total_penjualan_idr'])} ({c['penjualan']} transaksi)",
        f"Total pembelian bahan: {rupiah(facts['total_pembelian_idr'])} ({c['pembelian']} transaksi)",
        f"Total pengeluaran operasional: {rupiah(facts['total_pengeluaran_idr'])} ({c['pengeluaran']} transaksi)",
        f"Selisih penjualan dikurangi pembelian dan pengeluaran: {rupiah(facts['selisih_idr'])}",
    ]
    if facts["produk_terlaris"]:
        lines.append("Produk dengan penjualan tertinggi:")
        for i, p in enumerate(facts["produk_terlaris"], 1):
            qty = f" ({_fmt_qty(p['quantity'])} {p['unit']})" if p["quantity"] else ""
            lines.append(f"{i}. {p['item_name']}: {rupiah(p['total_idr'])}{qty}")
    if facts["biaya_terbesar"]:
        lines.append("Biaya terbesar:")
        for i, b in enumerate(facts["biaya_terbesar"], 1):
            lines.append(f"{i}. {b['item_name']} ({TX_LABEL[b['transaction_type']]}): {rupiah(b['total_idr'])}")
    lines.append(f"Transaksi tanpa harga (belum dihitung di total): {facts['transaksi_tanpa_harga']}")
    return "\n".join(lines)


def template_summary(facts: dict) -> str:
    """Ringkasan cadangan tanpa Gen AI. Hanya memakai angka dari facts."""
    c = facts["jumlah_transaksi"]
    parts = [f"Ringkasan {_period_text(facts)}:"]
    parts.append(f"penjualan {rupiah(facts['total_penjualan_idr'])} dari {c['penjualan']} transaksi.")
    parts.append(
        f"Pembelian bahan {rupiah(facts['total_pembelian_idr'])} ({c['pembelian']} transaksi) dan pengeluaran "
        f"operasional {rupiah(facts['total_pengeluaran_idr'])} ({c['pengeluaran']} transaksi), "
        f"sehingga selisihnya {rupiah(facts['selisih_idr'])}"
        + (" (biaya lebih besar dari penjualan)." if facts["selisih_idr"] < 0 else ".")
    )
    if facts["produk_terlaris"]:
        top = facts["produk_terlaris"][0]
        parts.append(f"Produk dengan penjualan tertinggi adalah {top['item_name']} ({rupiah(top['total_idr'])}).")
    if facts["biaya_terbesar"]:
        b = facts["biaya_terbesar"][0]
        parts.append(f"Biaya terbesar untuk {b['item_name']} ({rupiah(b['total_idr'])}).")
    if facts["transaksi_tanpa_harga"]:
        parts.append(
            f"Ada {facts['transaksi_tanpa_harga']} transaksi tanpa harga yang belum masuk hitungan, mohon dilengkapi."
        )
    return " ".join(parts)


NUM_RE = re.compile(r"\d+(?:[.,]\d+)*")


def _numbers(text: str) -> set[float]:
    return {v for v in (number_token(m) for m in NUM_RE.findall(text)) if v is not None}


def unverified_numbers(narrative: str, facts_text: str) -> list[float]:
    """Angka di narasi yang tidak ada di FAKTA (indikasi mengarang/menghitung sendiri)."""
    allowed = _numbers(facts_text)
    return sorted(n for n in _numbers(narrative) if n not in allowed)


def summarize(transactions: list[dict], period_label: str | None = None,
              client: GeminiClient | None = None) -> dict:
    facts = compute_facts(transactions, period_label)
    facts_text = render_facts(facts)
    result = {
        "facts": facts,
        "prompt": facts_text,
        "llm_output": None,
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }

    def fallback(reason: str) -> dict:
        return {**result, "summary": template_summary(facts), "source": "template",
                "model": None, "fallback_reason": reason}

    if client is None:
        return fallback("no_api_key")

    contents = [
        {"role": "user", "parts": [{"text": f"FAKTA:\n{FEW_SHOT_FACTS}"}]},
        {"role": "model", "parts": [{"text": FEW_SHOT_ANSWER}]},
        {"role": "user", "parts": [{"text": f"FAKTA:\n{facts_text}"}]},
    ]
    try:
        text = client.generate(SYSTEM_INSTRUCTION, contents)
    except GeminiError as e:
        logger.warning("Gemini gagal (%s), pakai template: %s", e.reason, e.detail)
        return fallback(e.reason)

    result["llm_output"] = text
    bad = unverified_numbers(text, facts_text)
    if bad:
        logger.warning("Narasi Gemini ditolak, angka tidak ada di fakta: %s", bad)
        return fallback("unverified_numbers")
    return {**result, "summary": text, "source": "gemini", "model": client.model, "fallback_reason": None}
