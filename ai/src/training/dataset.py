from __future__ import annotations

import random
from dataclasses import dataclass

import pandas as pd

from ..config import INTENTS, RANDOM_SEED
from ..data_loader import FikuData


@dataclass
class Utterance:
    text: str
    intent: str
    menu_id: str | None = None
    data_origin: str = "synthetic"


def _norm(s: str) -> str:
    return " ".join(str(s).lower().replace("-", " ").replace("_", " ").split())


def build_synthetic_dataset(data: FikuData, seed: int = RANDOM_SEED) -> pd.DataFrame:
    rng = random.Random(seed)
    rows: list[Utterance] = []
    menus = data.menu[["menu_id", "menu_name", "menu_category"]].to_dict("records")
    bahan = data.bahan["material_name"].dropna().tolist()

    tanya_hpp_tpl = [
        "berapa hpp {menu}", "hpp {menu} berapa", "hitung hpp {menu}",
        "modal {menu} berapa", "harga pokok {menu} per {unit} berapa",
        "kalau jual {menu} modalnya berapa", "berapa biaya produksi {menu}",
        "hpp untuk {menu} itu berapa ya", "mau cek hpp {menu}",
    ]
    tanya_resep_tpl = [
        "resep {menu} apa saja", "bahan {menu} apa aja", "cara buat {menu} pakai bahan apa",
        "komposisi {menu} gimana", "resep untuk {menu} tolong", "butuh bahan apa untuk {menu}",
        "lihat resep {menu}", "detail resep {menu}", "bahan bahan {menu} apa",
    ]
    catat_pembelian_tpl = [
        "beli {bahan} {qty} {unit} harga {harga}",
        "catat pembelian {bahan} {qty} {unit}", "tadi beli {bahan} {qty} {unit}",
        "belanja {bahan} {qty} {unit} total {harga}", "masukin pembelian {bahan} {qty} {unit}",
        "beli bahan {bahan} sebanyak {qty} {unit}", "pembelian {bahan} {qty} {unit} rp {harga}",
    ]
    catat_penjualan_tpl = [
        "jual {menu} {qty} {unit}", "catat penjualan {menu} {qty} {unit}",
        "terjual {menu} {qty} {unit}", "pesanan {menu} {qty} {unit}",
        "ada yang beli {menu} {qty} {unit}", "jual {menu} {qty} pcs total {harga}",
        "penjualan {menu} {qty} {unit} hari ini",
        "pak budi pesan {menu} {qty} {unit}", "bu ani minta {menu} {qty} {unit}",
        "kak rina order {menu} {qty} {unit}", "mau pesan {menu} {qty} {unit}",
        "ada pesanan {menu} {qty} {unit} dari pelanggan", "tolong catat pesanan {menu} {qty} {unit}",
        "mas {cust} pesan {menu} {qty} {unit}", "{cust} order {menu} {qty} {unit}",
        "pelanggan pesan {menu} {qty} {unit}", "minta kirim {menu} {qty} {unit}",
    ]
    tanya_riwayat_tpl = [
        "lihat riwayat penjualan hari ini", "berapa penjualan kemarin",
        "tampilkan transaksi minggu ini", "riwayat pembelian bahan",
        "laporan penjualan bulan ini", "cek transaksi kemarin",
        "riwayat order terbaru", "berapa total penjualan hari ini",
    ]
    lain_tpl = [
        "halo", "selamat pagi", "terima kasih", "siapa kamu",
        "apa kabar", "tolong bantu saya", "jam berapa sekarang",
        "cuaca hari ini gimana", "ceritakan lelucon",
    ]

    units = ["pcs", "cup", "jar", "box", "gram", "kg", "ml", "liter"]
    customers = ["budi", "ani", "rina", "dina", "sari", "pak joko", "bu maya"]
    short_names = {
        "nastar malay": ["nastar", "nastar malay"],
        "klappertart": ["klappertart", "klapper"],
        "soft cookies": ["soft cookies", "cookies"],
        "bolu kukus tanpa soda": ["bolu kukus", "bolu kukus tanpa soda"],
        "dimsum ayam+udang": ["dimsum", "dimsum ayam udang"],
        "serabi kinca durian": ["serabi", "serabi kinca durian"],
        "soes isi chantily": ["soes", "soes chantily"],
        "bluder original": ["bluder", "bluder original"],
        "telang sereh lemon": ["telang sereh lemon", "telang sereh"],
        "cold press juice": ["cold press juice", "jus cold press"],
        "cake tape keju cup": ["cake tape keju", "cake tape keju cup"],
    }
    for m in menus:
        name = _norm(m["menu_name"])
        unit = _norm(m.get("sales_unit", "pcs"))
        aliases = short_names.get(name, [name])
        for tpl in tanya_hpp_tpl:
            rows.append(Utterance(tpl.format(menu=name, unit=unit), "tanya_hpp", m["menu_id"]))
        for tpl in tanya_resep_tpl:
            rows.append(Utterance(tpl.format(menu=name), "tanya_resep", m["menu_id"]))
        for tpl in catat_penjualan_tpl:
            qty = rng.choice([1, 2, 3, 5, 10, 20])
            harga = rng.choice([15000, 20000, 35000, 50000, 100000])
            cust = rng.choice(customers)
            nm = rng.choice(aliases)
            rows.append(Utterance(tpl.format(menu=nm, qty=qty, unit=unit, harga=harga, cust=cust), "catat_penjualan", m["menu_id"]))
        # alias/short forms
        rows.append(Utterance(f"hpp {name}", "tanya_hpp", m["menu_id"]))
        rows.append(Utterance(f"resep {name}", "tanya_resep", m["menu_id"]))
        rows.append(Utterance(f"jual {name}", "catat_penjualan", m["menu_id"]))
        for nm in aliases:
            rows.append(Utterance(f"{rng.choice(customers)} pesan {nm} {rng.choice([2,5,10,20])} {unit}", "catat_penjualan", m["menu_id"]))

    for b in bahan:
        bname = _norm(b)
        for _ in range(2):
            qty = rng.choice([100, 250, 500, 1, 2, 5])
            unit = rng.choice(["gram", "kg", "ml", "liter", "pcs", "butir"])
            harga = rng.choice([10000, 15000, 20000, 35000, 50000])
            tpl = rng.choice(catat_pembelian_tpl)
            rows.append(Utterance(tpl.format(bahan=bname, qty=qty, unit=unit, harga=harga), "catat_pembelian"))

    for _ in range(30):
        rows.append(Utterance(rng.choice(tanya_riwayat_tpl), "tanya_riwayat"))
    for _ in range(30):
        rows.append(Utterance(rng.choice(lain_tpl), "lain_lain"))

    # Add some noisy/realistic variants
    noisy = []
    for r in rows:
        if rng.random() < 0.15:
            noisy.append(Utterance(r.text.replace("berapa", "brp").replace("harga", "hrg"), r.intent, r.menu_id))
        if rng.random() < 0.10:
            noisy.append(Utterance(r.text + " dong", r.intent, r.menu_id))
    rows.extend(noisy)

    df = pd.DataFrame([r.__dict__ for r in rows])
    df = df.drop_duplicates(subset=["text", "intent"]).reset_index(drop=True)
    # keep only known intents
    df = df[df["intent"].isin(INTENTS)].copy()
    return df


def save_dataset(df: pd.DataFrame, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(path, index=False, encoding="utf-8")
    return path
