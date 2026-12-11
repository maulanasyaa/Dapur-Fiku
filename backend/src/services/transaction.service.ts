import { Prisma, db } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { applyStockChange } from './ingredient.service.js';
import type {
  IngredientItemInput,
  ListTransactionsQuery,
  PurchaseInput,
  TransactionInput,
  TransactionUpdateInput,
} from '../types/transaction.js';

// Item selalu dikembalikan sesuai urutan input pengguna.
const withItems = {
  items: { orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.TransactionInclude;

type SavedTransaction = Prisma.TransactionGetPayload<{
  include: typeof withItems;
}>;

const findByRequestId = (userId: string, requestId: string) =>
  db.transaction.findUnique({
    where: { userId_requestId: { userId, requestId } },
    include: withItems,
  });

// ---------- Membandingkan request ulang dengan data tersimpan ----------

interface ComparableItem {
  ingredientId?: string | null;
  itemName?: string;
  unit?: string;
  quantity: number | Prisma.Decimal;
  unitPrice: number | Prisma.Decimal;
}

// Urutan item ikut dibandingkan karena merupakan bagian dari data tersimpan.
const itemSignature = (items: ComparableItem[], isPurchase: boolean) =>
  JSON.stringify(
    items.map((item) => [
      // Pembelian: nama & satuan berasal dari data bahan, bukan dari request.
      ...(isPurchase ? [item.ingredientId] : [item.itemName, item.unit]),
      Number(item.quantity),
      Number(item.unitPrice),
    ])
  );

const isSameRequest = (saved: SavedTransaction, input: TransactionInput) => {
  const isSale = input.type === 'penjualan';
  const isPurchase = input.type === 'pembelian-bahan';

  return (
    saved.type === input.type &&
    saved.date.toISOString().slice(0, 10) === input.date &&
    saved.category === input.category &&
    saved.description === (input.description || null) &&
    saved.customerName === ((isSale && input.customerName) || null) &&
    saved.paymentStatus === (isSale ? input.paymentStatus : null) &&
    itemSignature(saved.items, isPurchase) ===
      itemSignature(input.items, isPurchase)
  );
};

const replay = (saved: SavedTransaction, input: TransactionInput) => {
  if (saved.deletedAt) {
    throw new ApiError(409, 'Transaksi dengan requestId ini sudah dihapus');
  }
  if (!isSameRequest(saved, input)) {
    throw new ApiError(
      409,
      'requestId sudah dipakai untuk transaksi yang berbeda'
    );
  }
  return { transaction: saved, isReplay: true };
};

// ---------- Menyimpan transaksi baru ----------

// Ambil nama dan satuan dari database untuk setiap bahan yang dibeli.
const toPurchaseItems = async (
  tx: Prisma.TransactionClient,
  items: IngredientItemInput[]
) => {
  const ingredients = await tx.ingredient.findMany({
    where: { id: { in: items.map((item) => item.ingredientId) } },
  });
  const byId = new Map(ingredients.map((i) => [i.id, i]));

  return items.map((item) => {
    const ingredient = byId.get(item.ingredientId);
    if (!ingredient) throw new ApiError(404, 'Bahan baku tidak ditemukan');
    return { ...item, itemName: ingredient.name, unit: ingredient.unit };
  });
};

const calculateTotal = (items: { quantity: number; unitPrice: number }[]) => {
  const total = items
    .reduce(
      (sum, item) =>
        sum.add(new Prisma.Decimal(item.quantity).mul(item.unitPrice)),
      new Prisma.Decimal(0)
    )
    .toDecimalPlaces(2);

  if (total.gt('9999999999.99')) {
    throw new ApiError(400, 'Total transaksi terlalu besar');
  }
  return total;
};

// Tambah stok dan catat StockMovement untuk setiap item pembelian.
const addPurchasedStock = async (
  tx: Prisma.TransactionClient,
  saved: SavedTransaction,
  date: PurchaseInput['date']
) => {
  // Urutan bahan dibuat tetap agar dua pembelian bersamaan tidak saling kunci.
  const items = [...saved.items].sort((a, b) =>
    a.ingredientId!.localeCompare(b.ingredientId!)
  );

  for (const item of items) {
    await tx.ingredient.update({
      where: { id: item.ingredientId! },
      data: { stock: { increment: item.quantity } },
    });
    await tx.stockMovement.create({
      data: {
        ingredientId: item.ingredientId!,
        transactionItemId: item.id,
        type: 'in',
        quantity: item.quantity,
        note: 'Pembelian bahan',
        date: new Date(date),
      },
    });
  }
};

/**
 * Reduksi stok otomatis saat penjualan, berdasarkan resep produk.
 * Setiap item penjualan memakai bahan sesuai recipe (quantity per yield).
 * Stok dikurangi per bahan; jika tidak cukup, transaksi ditolak.
 */
const applySaleStockDeduction = async (
  tx: Prisma.TransactionClient,
  saved: SavedTransaction,
  date: string
) => {
  const productNames = saved.items.map((item) => item.itemName);
  const products = await tx.product.findMany({
    where: { name: { in: productNames } },
    include: {
      recipe: {
        include: {
          ingredients: { include: { ingredient: true } },
        },
      },
    },
  });
  const recipeByProduct = new Map(
    products.filter((p) => p.recipe).map((p) => [p.name, p.recipe!])
  );

  // Kebutuhan bahan agregat per transaksi.
  const need = new Map<string, { name: string; qty: Prisma.Decimal }>();
  const addNeed = (id: string, name: string, qty: Prisma.Decimal) => {
    const cur = need.get(id);
    need.set(id, { name, qty: cur ? cur.qty.add(qty) : qty });
  };

  for (const item of saved.items) {
    const recipe = recipeByProduct.get(item.itemName);
    if (!recipe) continue; // produk tanpa resep tidak mengurangi stok
    const yieldQty = Number(recipe.yieldQuantity) || 1;
    const factor = new Prisma.Decimal(item.quantity).div(yieldQty);
    for (const line of recipe.ingredients) {
      addNeed(
        line.ingredientId,
        line.ingredient.name,
        new Prisma.Decimal(line.quantity).mul(factor)
      );
    }
  }

  // Urutan tetap agar tidak saling kunci.
  const entries = [...need.entries()].sort(([a], [b]) => a.localeCompare(b));
  for (const [ingredientId, { name, qty }] of entries) {
    await applyStockChange(tx, {
      ingredientId,
      type: 'out',
      quantity: qty.toNumber(),
    }).catch((error) => {
      if (error instanceof ApiError) {
        throw new ApiError(400, `Stok ${name} tidak mencukupi untuk penjualan ini`);
      }
      throw error;
    });
    await tx.stockMovement.create({
      data: {
        ingredientId,
        type: 'out',
        quantity: qty.toNumber(),
        note: 'Penjualan',
        date: new Date(date),
      },
    });
  }
};

// Kolom header yang diisi dari input, dipakai saat simpan dan edit.
const toHeader = (input: TransactionInput | TransactionUpdateInput) => {
  const isSale = input.type === 'penjualan';
  return {
    date: new Date(input.date),
    category: input.category,
    description: input.description || null,
    customerName: (isSale && input.customerName) || null,
    paymentStatus: isSale ? input.paymentStatus : null,
  };
};

const saveTransaction = (userId: string, input: TransactionInput) =>
  db.$transaction(async (tx) => {
    const items =
      input.type === 'pembelian-bahan'
        ? await toPurchaseItems(tx, input.items)
        : input.items;

    // requestId unik: disimpan lebih dulu, sebelum stok disentuh.
    const saved = await tx.transaction.create({
      data: {
        userId,
        requestId: input.requestId,
        type: input.type,
        ...toHeader(input),
        source: input.source ?? 'manual',
        totalAmount: calculateTotal(items),
        items: {
          create: items.map((item, sortOrder) => ({ ...item, sortOrder })),
        },
      },
      include: withItems,
    });

    if (input.type === 'pembelian-bahan') {
      await addPurchasedStock(tx, saved, input.date);
    }

    if (input.type === 'penjualan') {
      await applySaleStockDeduction(tx, saved, input.date);
    }

    return saved;
  });

export const createTransaction = async (
  userId: string,
  input: TransactionInput
) => {
  const existing = await findByRequestId(userId, input.requestId);
  if (existing) return replay(existing, input);

  try {
    const transaction = await saveTransaction(userId, input);
    return { transaction, isReplay: false };
  } catch (error) {
    // Dua request identik datang bersamaan: yang kalah memakai hasil pemenang.
    if ((error as { code?: string }).code === 'P2002') {
      const winner = await findByRequestId(userId, input.requestId);
      if (winner) return replay(winner, input);
    }
    throw error;
  }
};

// ---------- Mengubah transaksi ----------

// Catatan stok dan pesan penolakan, berbeda antara edit dan hapus.
const CORRECTIONS = {
  edit: {
    verb: 'diubah',
    note: 'Koreksi pembelian',
    purpose: 'koreksi ini',
    blocked: 'Jumlah dan bahan tidak bisa diubah',
  },
  hapus: {
    verb: 'dihapus',
    note: 'Pembatalan pembelian',
    purpose: 'menghapus pembelian ini',
    blocked: 'Transaksi tidak bisa dihapus',
  },
};

type Correction = keyof typeof CORRECTIONS;

// Stok hanya bisa dikoreksi jika bahan lama masih ada dengan satuan yang sama.
const assertCorrectable = async (
  tx: Prisma.TransactionClient,
  saved: SavedTransaction,
  action: Correction
) => {
  const { verb } = CORRECTIONS[action];
  const ingredients = await tx.ingredient.findMany({
    where: { id: { in: saved.items.flatMap((i) => i.ingredientId ?? []) } },
  });
  const unitById = new Map(ingredients.map((i) => [i.id, i.unit]));

  for (const item of saved.items) {
    const unit = unitById.get(item.ingredientId ?? '');
    if (unit === undefined) {
      throw new ApiError(
        409,
        `Bahan ${item.itemName} sudah dihapus, transaksi tidak bisa ${verb}`
      );
    }
    if (unit !== item.unit) {
      throw new ApiError(
        409,
        `Satuan ${item.itemName} sudah berubah, transaksi tidak bisa ${verb}`
      );
    }
  }
};

// Terapkan selisih (baru - lama) per bahan dan catat sebagai koreksi.
const correctStock = async (
  tx: Prisma.TransactionClient,
  saved: SavedTransaction,
  items: { ingredientId: string; itemName: string; quantity: number }[],
  action: Correction,
  date: string
) => {
  const { note, purpose, blocked } = CORRECTIONS[action];
  const diff = new Map<string, { name: string; delta: Prisma.Decimal }>();
  const add = (id: string, name: string, quantity: Prisma.Decimal) => {
    const delta = diff.get(id)?.delta.add(quantity) ?? quantity;
    diff.set(id, { name, delta });
  };
  for (const item of saved.items) {
    add(item.ingredientId!, item.itemName, item.quantity.neg());
  }
  for (const item of items) {
    const quantity = new Prisma.Decimal(item.quantity);
    add(item.ingredientId, item.itemName, quantity);
  }

  // Urutan sama dengan addPurchasedStock agar tidak saling kunci.
  const changes = [...diff]
    .filter(([, { delta }]) => !delta.isZero())
    .sort(([a], [b]) => a.localeCompare(b));

  for (const [ingredientId, { name, delta }] of changes) {
    const movement = {
      ingredientId,
      type: delta.isPositive() ? ('in' as const) : ('out' as const),
      quantity: delta.abs().toNumber(),
    };
    try {
      await applyStockChange(tx, movement);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      throw new ApiError(400, `Stok ${name} tidak mencukupi untuk ${purpose}`);
    }
    await tx.stockMovement.create({
      data: { ...movement, note, date: new Date(date) },
    });
  }

  // Dicek setelah baris bahan terkunci oleh perubahan di atas. Hitung fisik
  // sesudah pembelian sudah mencakup barangnya, jadi koreksi akan dobel.
  const adjusted = await tx.stockMovement.findFirst({
    where: {
      ingredientId: { in: changes.map(([id]) => id) },
      type: 'adjustment',
      createdAt: { gt: saved.createdAt },
    },
    include: { ingredient: { select: { name: true } } },
  });
  if (adjusted) {
    throw new ApiError(
      409,
      `Stok ${adjusted.ingredient.name} sudah disesuaikan setelah pembelian ini. ${blocked}`
    );
  }
};

export const updateTransaction = (
  userId: string,
  id: string,
  input: TransactionUpdateInput
) =>
  db.$transaction(async (tx) => {
    // Mengunci baris sekaligus memastikan data belum berubah sejak dibaca:
    // edit bersamaan menunggu di sini, lalu tidak cocok lagi.
    const { count } = await tx.transaction.updateMany({
      where: {
        id,
        userId,
        deletedAt: null,
        updatedAt: new Date(input.updatedAt),
      },
      data: { updatedAt: new Date() },
    });
    const saved = await tx.transaction.findFirst({
      where: { id, userId, deletedAt: null },
      include: withItems,
    });
    if (!saved) throw new ApiError(404, 'Transaksi tidak ditemukan');
    if (count === 0) {
      throw new ApiError(
        409,
        'Transaksi sudah diubah. Muat ulang halaman lalu coba lagi'
      );
    }
    if (saved.type !== input.type) {
      throw new ApiError(409, 'Jenis transaksi tidak bisa diubah');
    }

    let items;
    if (input.type === 'pembelian-bahan') {
      await assertCorrectable(tx, saved, 'edit');
      items = await toPurchaseItems(tx, input.items);
      await correctStock(tx, saved, items, 'edit', input.date);
    } else {
      items = input.items;
    }

    // Baris item dipertahankan jika susunan bahannya sama, agar StockMovement
    // lama tetap terhubung ke itemnya.
    const keepRows =
      items.length === saved.items.length &&
      items.every(
        (item, i) =>
          ('ingredientId' in item ? item.ingredientId : null) ===
          saved.items[i].ingredientId
      );
    const rows = items.map((item, sortOrder) => ({ ...item, sortOrder }));

    return tx.transaction.update({
      where: { id },
      data: {
        ...toHeader(input),
        totalAmount: calculateTotal(items),
        items: keepRows
          ? {
              update: rows.map((data, i) => ({
                where: { id: saved.items[i].id },
                data,
              })),
            }
          : { deleteMany: {}, create: rows },
      },
      omit: { requestId: true },
      include: withItems,
    });
  });

// ---------- Menghapus transaksi ----------

// Soft delete: baris, item, dan catatan stok tetap ada untuk audit.
export const deleteTransaction = (userId: string, id: string) =>
  db.$transaction(async (tx) => {
    // Menandai sekaligus mengunci baris: hapus/edit bersamaan menunggu di sini.
    const { count } = await tx.transaction.updateMany({
      where: { id, userId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (count === 0) throw new ApiError(404, 'Transaksi tidak ditemukan');

    const saved = await tx.transaction.findUniqueOrThrow({
      where: { id },
      include: withItems,
    });
    if (saved.type === 'pembelian-bahan') {
      // Bahan yang sudah dihapus tidak punya stok untuk dikembalikan.
      const remaining = {
        ...saved,
        items: saved.items.filter((item) => item.ingredientId),
      };
      await assertCorrectable(tx, remaining, 'hapus');
      const date = saved.date.toISOString().slice(0, 10);
      await correctStock(tx, remaining, [], 'hapus', date);
    }
    return { id };
  });

// ---------- Membaca riwayat ----------

export const listTransactions = async (
  userId: string,
  { page, limit, startDate, endDate, type }: ListTransactionsQuery
) => {
  const where: Prisma.TransactionWhereInput = {
    userId,
    deletedAt: null,
    type: type && { in: type },
    date: {
      gte: startDate ? new Date(startDate) : undefined,
      lte: endDate ? new Date(endDate) : undefined,
    },
  };

  const [data, total] = await Promise.all([
    db.transaction.findMany({
      where,
      // id sebagai penentu terakhir agar halaman tidak tumpang tindih.
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        type: true,
        date: true,
        category: true,
        description: true,
        customerName: true,
        paymentStatus: true,
        totalAmount: true,
        createdAt: true,
        // Nama item dipakai sebagai label jika keterangan kosong.
        items: { select: { itemName: true }, orderBy: { sortOrder: 'asc' } },
      },
    }),
    db.transaction.count({ where }),
  ]);

  return {
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

export const getTransactionById = async (userId: string, id: string) => {
  // userId ikut di where: milik orang lain diperlakukan sama dengan tidak ada.
  const transaction = await db.transaction.findFirst({
    where: { id, userId, deletedAt: null },
    omit: { requestId: true },
    include: withItems,
  });
  if (!transaction) throw new ApiError(404, 'Transaksi tidak ditemukan');
  return transaction;
};
