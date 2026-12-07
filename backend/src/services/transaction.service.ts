import { Prisma, db } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import type {
  IngredientItemInput,
  ListTransactionsQuery,
  PurchaseInput,
  TransactionInput,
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

const saveTransaction = (userId: string, input: TransactionInput) =>
  db.$transaction(async (tx) => {
    const items =
      input.type === 'pembelian-bahan'
        ? await toPurchaseItems(tx, input.items)
        : input.items;
    const isSale = input.type === 'penjualan';

    // requestId unik: disimpan lebih dulu, sebelum stok disentuh.
    const saved = await tx.transaction.create({
      data: {
        userId,
        requestId: input.requestId,
        type: input.type,
        date: new Date(input.date),
        category: input.category,
        description: input.description || null,
        customerName: (isSale && input.customerName) || null,
        paymentStatus: isSale ? input.paymentStatus : null,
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

// ---------- Membaca riwayat ----------

export const listTransactions = async (
  userId: string,
  { page, limit, startDate, endDate, type }: ListTransactionsQuery
) => {
  const where: Prisma.TransactionWhereInput = {
    userId,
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
    where: { id, userId },
    omit: { requestId: true },
    include: withItems,
  });
  if (!transaction) throw new ApiError(404, 'Transaksi tidak ditemukan');
  return transaction;
};
