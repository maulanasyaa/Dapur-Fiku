"""Bangun dataset berlabel (BIO) untuk ekstraksi transaksi.

Sumber nilai (barang, jumlah, satuan, harga) diambil dari tabel transaksi
dataset tim Data Science, semuanya berlabel DUMMY: `Pembelian_Bahan` dan
`Penjualan_Detail` dari zip, `Pengeluaran` dari `data/Pengeluaran.csv`
(kiriman terbaru tim DS, 181 baris; versi di zip masih 31 baris).
Kalimat ucapan dibuat dari template bergaya hasil
Speech-to-Text (huruf kecil, tanpa tanda baca, angka/kata bilangan campur).

Anti-leakage:
- Split per *record transaksi* (satu record tidak pernah ada di train dan test).
- Sebagian template hanya dipakai untuk test, sehingga test mengukur
  kemampuan pada pola kalimat yang belum pernah dilihat model.
"""
from __future__ import annotations

import io
import random
import re
import zipfile

import pandas as pd

from ..config import DATA_DIR, DATASET_ZIP, RANDOM_SEED
from ..data_loader import _parse_idr
from .parse import tokenize

TX_TYPES = ("pembelian", "penjualan", "pengeluaran")
SLOT_LABEL = {"item": "ITEM", "qty": "QTY", "unit": "UNIT", "price": "PRICE"}

# (template_id, template, role). role: train | val (hanya val+test) | test (hanya test)
TEMPLATES = {
    "pembelian": [
        ("P01", "beli {item} {qty} {unit} {price}", "train"),
        ("P02", "beli {item} {qty} {unit} harga {price}", "train"),
        ("P03", "tadi belanja {item} {qty} {unit} total {price}", "train"),
        ("P04", "catat pembelian {item} {qty} {unit} seharga {price}", "train"),
        ("P05", "abis beli {qty} {unit} {item} {price}", "train"),
        ("P06", "belanja bahan {item} sebanyak {qty} {unit} bayar {price}", "train"),
        ("P07", "beli {item} {qty} {unit}", "train"),
        ("P08", "beli {item} {price}", "train"),
        ("P09", "pembelian {item} {qty} {unit} {price} di {supplier}", "train"),
        ("P10", "beli {item} {qty}", "train"),
        ("P13", "habis {price} buat beli {item} {qty} {unit}", "train"),
        ("P14", "tadi ke pasar beli {item} {qty} {unit} bayarnya {price}", "val"),
        ("P15", "beli lagi {qty} {unit} {item} buat stok {price}", "val"),
        ("P11", "kulakan {item} {qty} {unit} habis {price}", "test"),
        ("P12", "barusan beli {qty} {unit} {item} di {supplier} totalnya {price}", "test"),
    ],
    "penjualan": [
        ("S01", "jual {item} {qty} {unit} {price}", "train"),
        ("S02", "{cust} pesan {item} {qty} {unit} total {price}", "train"),
        ("S03", "terjual {qty} {unit} {item} {price}", "train"),
        ("S04", "catat penjualan {item} {qty} {unit}", "train"),
        ("S05", "ada yang beli {item} {qty} {unit} bayar {price}", "train"),
        ("S06", "order {item} {qty} {unit} dari {cust} {price}", "train"),
        ("S07", "jual {item} {qty} {unit} ke {cust}", "train"),
        ("S08", "{cust} beli {item} {qty} {unit} {price}", "train"),
        ("S09", "penjualan {item} {price}", "train"),
        ("S12", "{cust} ambil {item} {qty} {unit} bayar {price}", "val"),
        ("S13", "hari ini kejual {item} {qty} {unit}", "val"),
        ("S10", "laku {item} {qty} {unit} dapat {price}", "test"),
        ("S11", "pesanan {cust} {item} {qty} {unit} sudah dibayar {price}", "test"),
    ],
    "pengeluaran": [
        ("E01", "bayar {item} {price}", "train"),
        ("E02", "pengeluaran {item} {price}", "train"),
        ("E03", "keluar uang buat {item} {price}", "train"),
        ("E04", "catat pengeluaran {item} sebesar {price}", "train"),
        ("E05", "beli {item} {price}", "train"),
        ("E06", "isi {item} {price}", "train"),
        ("E07", "bayar {item}", "train"),
        ("E10", "{price} buat {item}", "train"),
        ("E11", "keluar {price} buat {item}", "val"),
        ("E12", "bayar tagihan {item} {price}", "val"),
        ("E08", "tadi bayar {item} totalnya {price}", "test"),
        ("E09", "biaya {item} bulan ini {price}", "test"),
    ],
}

PREFIXES = ["", "", "", "eh", "oke", "tolong", "catat ya", "hari ini"]
SUFFIXES = ["", "", "", "ya", "tadi", "hari ini", "kemarin"]

SPOKEN_UNITS = {
    "kg": ["kg", "kilo", "kilogram"], "gram": ["gram", "gr"], "liter": ["liter", "ltr"],
    "butir": ["butir"], "pack": ["pack", "pak", "bungkus"], "botol": ["botol"],
    "tray": ["tray", "rak"], "pcs": ["pcs", "biji", "buah"], "jar": ["jar", "toples"],
    "porsi": ["porsi"], "cup": ["cup", "gelas"],
}

MENU_ALIASES = {
    "klappertart": ["klappertart", "klapertart", "klapper"],
    "bluder original": ["bluder", "bluder original"],
    "soft cookies": ["soft cookies", "cookies"],
    "milk bun isi 2 pcs/cup": ["milk bun", "roti milk bun"],
    "cake tape keju cup": ["cake tape keju", "cake tape"],
    "soes isi chantily": ["soes", "soes chantily", "kue sus"],
    "telang sereh lemon": ["telang sereh lemon", "es telang"],
    "serabi kinca durian": ["serabi", "serabi durian"],
    "dimsum ayam+udang": ["dimsum", "dimsum ayam udang"],
    "karipap": ["karipap"],
    "nastar malay": ["nastar", "nastar malay"],
    "bolu kukus tanpa soda": ["bolu kukus", "bolu"],
    "cold press juice": ["jus", "cold press juice", "jus cold press"],
}

MATERIAL_EXTRA_ALIASES = {
    "gula pasir": ["gula"],
    "telur ayam ras": ["telur"],
    "tepung terigu protein sedang": ["terigu"],
    "susu uht full cream": ["susu uht"],
}

EXPENSE_ITEMS = {
    "Administrasi": ["atk", "fotokopi", "materai", "alat tulis"],
    "Gas": ["gas", "gas elpiji", "tabung lpg", "gas lpg"],
    "Air": ["air galon", "tagihan air", "pdam"],
    "Perawatan alat": ["servis mixer", "servis oven", "perbaikan freezer"],
    "Transportasi": ["bensin", "ongkos ojek", "transport belanja"],
    "Listrik": ["listrik", "token listrik", "tagihan listrik"],
    "Internet/Komunikasi": ["paket data", "pulsa", "wifi"],
    "Kebersihan": ["sabun cuci", "tisu", "sarung tangan plastik"],
    "Marketing": ["iklan instagram", "promosi", "cetak brosur"],
    "Kemasan": ["stiker label", "kemasan", "plastik kemasan"],
    "Ongkir Kirim Pesanan": ["ongkir", "ongkos kirim", "ongkir kurir"],
    "Parkir": ["parkir", "uang parkir"],
    "Gaji/Upah": ["gaji karyawan", "upah", "upah harian"],
}

_DIGITS = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan"]


def int_to_words(n: int) -> str:
    """Bilangan bulat -> kata bilangan Indonesia (untuk meniru hasil STT)."""
    if n < 10:
        return _DIGITS[n]
    if n == 10:
        return "sepuluh"
    if n == 11:
        return "sebelas"
    if n < 20:
        return f"{_DIGITS[n - 10]} belas"
    if n < 100:
        rest = f" {int_to_words(n % 10)}" if n % 10 else ""
        return f"{_DIGITS[n // 10]} puluh{rest}"
    if n < 1000:
        head = "seratus" if n < 200 else f"{_DIGITS[n // 100]} ratus"
        return head + (f" {int_to_words(n % 100)}" if n % 100 else "")
    if n < 1_000_000:
        head = "seribu" if n < 2000 else f"{int_to_words(n // 1000)} ribu"
        return head + (f" {int_to_words(n % 1000)}" if n % 1000 else "")
    head = "sejuta" if n < 2_000_000 else f"{int_to_words(n // 1_000_000)} juta"
    return head + (f" {int_to_words(n % 1_000_000)}" if n % 1_000_000 else "")


def _dots(n: int) -> str:
    return f"{n:,}".replace(",", ".")


def spoken_price(n: int, rng: random.Random) -> str:
    options = [_dots(n), f"rp{_dots(n)}", f"rp {_dots(n)}", str(n)]
    if n % 1000 == 0:
        k = n // 1000
        options += [f"{k} ribu", f"{k}rb", f"{k}k", f"{k} ribu", int_to_words(n)]
    elif n % 100 == 0:
        options += [f"{n / 1000:.1f}".replace(".", ",") + " ribu", int_to_words(n)]
    return rng.choice(options)


def spoken_qty(q: float, rng: random.Random) -> str:
    if float(q).is_integer():
        q = int(q)
        if q <= 20 and rng.random() < 0.3:
            return int_to_words(q)
        return str(q)
    if q == 0.5 and rng.random() < 0.5:
        return "setengah"
    return str(q).replace(".", ",")


def _name_variants(name: str) -> list[str]:
    base = re.sub(r"\(.*?\)", " ", name.split("/")[0]).lower()
    toks = tokenize(base)
    variants = [" ".join(toks)]
    if len(toks) > 2:
        variants.append(" ".join(toks[:2]))
    variants += MATERIAL_EXTRA_ALIASES.get(" ".join(toks), [])
    return list(dict.fromkeys(v for v in variants if v))


def _read(z: zipfile.ZipFile, name: str) -> pd.DataFrame:
    return pd.read_csv(io.BytesIO(z.read(name)))


EXPENSES_CSV = DATA_DIR / "Pengeluaran.csv"


def load_records(zip_path=DATASET_ZIP, expenses_path=EXPENSES_CSV) -> list[dict]:
    """Satu dict per record transaksi asli dengan nilai gold dari tabel."""
    with zipfile.ZipFile(zip_path) as z:
        beli = _read(z, "Pembelian_Bahan.csv")
        jual = _read(z, "Penjualan_Detail.csv")
        order = _read(z, "Penjualan_Order.csv")
    keluar = pd.read_csv(expenses_path)

    customers = order.set_index("order_id")["customer_name"].to_dict()
    records = []
    for r in beli.itertuples():
        records.append({
            "record_id": f"PB:{r.purchase_id}", "tx_type": "pembelian",
            "names": _name_variants(r.material_name),
            "qty": _parse_idr(r.purchase_quantity),
            "unit": str(r.purchase_unit).split()[0].lower(),
            "price": int(round(_parse_idr(r.total_purchase_idr))),
            "supplier": str(r.supplier_name_dummy).lower(),
        })
    for r in keluar.itertuples():
        records.append({
            "record_id": f"EXP:{r.expense_id}", "tx_type": "pengeluaran",
            "names": EXPENSE_ITEMS.get(r.expense_category, [r.expense_category.lower()]),
            "qty": None, "unit": None,
            "price": int(round(_parse_idr(r.amount_idr))),
        })
    for r in jual.itertuples():
        unit = str(r.sales_unit).split()[0].lower()
        records.append({
            "record_id": f"SL:{r.transaction_line_id}", "tx_type": "penjualan",
            "names": MENU_ALIASES.get(r.product_name.lower(), _name_variants(r.product_name)),
            "qty": float(r.quantity),
            "unit": "botol" if unit == "bottle" else unit,
            "price": int(round(_parse_idr(r.gross_sales_idr))),
            "customer": str(customers.get(r.order_id, "")).lower(),
        })
    return records


def render(template: str, slots: dict[str, str]) -> tuple[list[str], list[str]]:
    tokens: list[str] = []
    tags: list[str] = []
    for part in template.split():
        m = re.fullmatch(r"\{(\w+)\}", part)
        if not m:
            toks = tokenize(part)
            tokens += toks
            tags += ["O"] * len(toks)
            continue
        name = m.group(1)
        toks = tokenize(slots[name])
        label = SLOT_LABEL.get(name)
        tokens += toks
        if label:
            tags += [f"B-{label}"] + [f"I-{label}"] * (len(toks) - 1)
        else:
            tags += ["O"] * len(toks)
    return tokens, tags


def make_example(rec: dict, tpl_id: str, template: str, rng: random.Random) -> dict:
    qty, unit = rec["qty"], rec["unit"]
    if unit == "kg" and qty and rng.random() < 0.15:
        qty, unit = qty * 1000, "gram"

    item = rng.choice(rec["names"])
    cust = rec.get("customer") or "pelanggan"
    slots = {
        "item": item,
        "qty": spoken_qty(qty, rng) if qty is not None else "",
        "unit": rng.choice(SPOKEN_UNITS.get(unit, [unit or ""])),
        "price": spoken_price(rec["price"], rng),
        "cust": f"{rng.choice(['bu', 'pak', 'kak', 'mbak', 'mas', ''])} {cust}".strip(),
        "supplier": rec.get("supplier", "pasar"),
    }
    text = " ".join(p for p in [rng.choice(PREFIXES), template, rng.choice(SUFFIXES)] if p)
    tokens, tags = render(text, slots)

    gold = {
        "transaction_type": rec["tx_type"],
        "item_name": " ".join(tokenize(item)),
        "quantity": (int(qty) if float(qty).is_integer() else qty) if "{qty}" in template else None,
        "unit": unit if "{unit}" in template else None,
        "price_idr": rec["price"] if "{price}" in template else None,
    }
    return {
        "text": " ".join(tokens), "tokens": tokens, "tags": tags, "gold": gold,
        "record_id": rec["record_id"], "template_id": tpl_id,
        "data_origin": "synthetic_from_dataset_dapur_fiku_dummy",
    }


# Kalimat per record, menyeimbangkan jumlah kalimat antarjenis (~600-700 kalimat dasar
# masing-masing): penjualan 708 record x1, pembelian 156 x4, pengeluaran 181 x4.
PER_RECORD = {"pembelian": 4, "pengeluaran": 4, "penjualan": 1}


def assign_splits(records: list[dict], rng: random.Random, test_frac=0.2, val_frac=0.15) -> dict[str, str]:
    split = {}
    for tx in TX_TYPES:
        ids = sorted(r["record_id"] for r in records if r["tx_type"] == tx)
        rng.shuffle(ids)
        n_test = max(1, round(len(ids) * test_frac))
        n_val = max(1, round(len(ids) * val_frac))
        for i, rid in enumerate(ids):
            split[rid] = "test" if i < n_test else "val" if i < n_test + n_val else "train"
    return split


ALLOWED_ROLES = {"train": {"train"}, "val": {"train", "val"}, "test": {"train", "val", "test"}}

# Frasa konteks yang disisipkan saat augmentasi (label O). Mengajari model bahwa
# span barang/harga berhenti sebelum kata sambung seperti "di", "buat", "untuk".
CONTEXT_PHRASES = ["di pasar", "di warung", "buat stok", "untuk pesanan", "buat produksi", "yang biasa", "lagi", "dulu"]


def augment(example: dict, rng: random.Random) -> dict:
    """Sisipkan satu frasa konteks di batas antar-span (tidak memotong span)."""
    tokens, tags = example["tokens"], example["tags"]
    cuts = [i for i in range(1, len(tokens) + 1) if i == len(tokens) or not tags[i].startswith("I-")]
    i = rng.choice(cuts)
    phrase = tokenize(rng.choice(CONTEXT_PHRASES))
    new_tokens = tokens[:i] + phrase + tokens[i:]
    return {
        **example,
        "tokens": new_tokens,
        "tags": tags[:i] + ["O"] * len(phrase) + tags[i:],
        "text": " ".join(new_tokens),
        "augmented": True,
    }


def build_dataset(seed: int = RANDOM_SEED, augment_frac: float = 0.5) -> list[dict]:
    """augment_frac: porsi kalimat train yang diberi salinan augmentasi (0 = tanpa augmentasi)."""
    rng = random.Random(seed)
    records = load_records()
    split = assign_splits(records, rng)
    rows = []
    for rec in records:
        s = split[rec["record_id"]]
        pool = [t for t in TEMPLATES[rec["tx_type"]] if t[2] in ALLOWED_ROLES[s]]
        for tpl_id, template, _ in rng.sample(pool, min(PER_RECORD[rec["tx_type"]], len(pool))):
            ex = make_example(rec, tpl_id, template, rng)
            ex["split"] = s
            ex["augmented"] = False
            rows.append(ex)
    aug_rng = random.Random(seed + 1)
    rows += [augment(r, aug_rng) for r in rows if r["split"] == "train" and aug_rng.random() < augment_frac]
    return rows
