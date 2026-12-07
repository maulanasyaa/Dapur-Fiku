import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/config/db.js';
import * as ingredientServices from '../src/services/ingredient.service.js';

const cleanDatabase = async () => {
  await db.stockMovement.deleteMany();
  await db.transaction.deleteMany(); // item ikut terhapus (cascade)
  await db.ingredient.deleteMany();
  await db.user.deleteMany();
};

const createUser = (email = 'tes@example.com') =>
  db.user.create({ data: { name: 'Tes', email, passwordHash: 'bukan-hash' } });

const createFlour = () =>
  ingredientServices.createIngredient({
    code: 'TPG',
    name: 'Tepung terigu',
    category: 'Bahan pokok',
    unit: 'kg',
    unitPrice: 12000,
    minimumStock: 1,
    stock: 10,
  });

const createPurchase = (
  userId: string,
  ingredientId: string,
  requestId?: string
) =>
  db.transaction.create({
    data: {
      userId,
      requestId,
      type: 'pembelian-bahan',
      date: new Date('2026-12-07'),
      category: 'Bahan pokok',
      totalAmount: 75000,
      items: {
        create: [
          {
            ingredientId,
            itemName: 'Tepung terigu',
            quantity: 5,
            unit: 'kg',
            unitPrice: 15000,
          },
        ],
      },
    },
    include: { items: true },
  });

const createPurchaseMovement = (
  ingredientId: string,
  transactionItemId: string
) =>
  db.stockMovement.create({
    data: {
      ingredientId,
      transactionItemId,
      type: 'in',
      quantity: 5,
      date: new Date('2026-12-07'),
    },
  });

beforeEach(async () => {
  const [{ name }] = await db.$queryRaw<
    { name: string }[]
  >`SELECT current_database() AS name`;
  // Pengaman: jangan pernah menghapus isi database development.
  if (!name.endsWith('_test')) throw new Error(`Bukan database test: ${name}`);
  await cleanDatabase();
});

afterAll(async () => {
  await cleanDatabase();
  await db.$disconnect();
});

describe('tipe waktu dan timezone', () => {
  it('menyimpan date tanpa bergeser hari', async () => {
    const user = await createUser();
    const flour = await createFlour();
    const created = await createPurchase(user.id, flour.id);

    const [row] = await db.$queryRaw<
      { date: string }[]
    >`SELECT "date"::text AS date FROM "Transaction" WHERE id = ${created.id}`;

    expect(row.date).toBe('2026-12-07');
    expect(created.date.toISOString()).toBe('2026-12-07T00:00:00.000Z');
  });

  it('menyimpan createdAt sebagai waktu yang benar', async () => {
    const user = await createUser();
    const flour = await createFlour();
    const before = Date.now();
    const created = await createPurchase(user.id, flour.id);
    const after = Date.now();

    const [row] = await db.$queryRaw<
      { ms: number }[]
    >`SELECT (EXTRACT(EPOCH FROM "createdAt") * 1000)::float8 AS ms FROM "Transaction" WHERE id = ${created.id}`;
    const saved = await db.transaction.findUniqueOrThrow({
      where: { id: created.id },
    });

    // Nilai di database dan nilai yang dibaca Prisma harus sama-sama tepat.
    for (const time of [row.ms, saved.createdAt.getTime()]) {
      expect(time).toBeGreaterThanOrEqual(before - 1000);
      expect(time).toBeLessThanOrEqual(after + 1000);
    }
  });

  it('tidak menggeser createdAt pada tabel lama (TIMESTAMP)', async () => {
    const before = Date.now();
    const flour = await createFlour();

    expect(Math.abs(flour.createdAt.getTime() - before)).toBeLessThan(5000);
    const [row] = await db.$queryRaw<
      { ms: number }[]
    >`SELECT (EXTRACT(EPOCH FROM "createdAt") * 1000)::float8 AS ms FROM "Ingredient" WHERE id = ${flour.id}`;
    expect(Math.abs(row.ms - before)).toBeLessThan(5000);
  });

  it('menyimpan tanggal StockMovement sama dengan tanggal transaksi', async () => {
    const user = await createUser();
    const flour = await createFlour();
    const purchase = await createPurchase(user.id, flour.id);
    const movement = await createPurchaseMovement(
      flour.id,
      purchase.items[0].id
    );

    expect(movement.date.toISOString()).toBe(purchase.date.toISOString());
  });
});

describe('constraint transaksi', () => {
  it('mengizinkan paymentStatus NULL', async () => {
    const user = await createUser();
    const flour = await createFlour();
    const purchase = await createPurchase(user.id, flour.id);

    expect(purchase.paymentStatus).toBeNull();
    expect(purchase.source).toBe('manual');
  });

  it('menolak requestId yang sama dari user yang sama', async () => {
    const user = await createUser();
    const flour = await createFlour();
    await createPurchase(user.id, flour.id, 'req-1');

    await expect(
      createPurchase(user.id, flour.id, 'req-1')
    ).rejects.toMatchObject({ code: 'P2002' });
    expect(await db.transaction.count()).toBe(1);
  });

  it('mengizinkan requestId sama dari user berbeda, dan banyak NULL', async () => {
    const first = await createUser();
    const second = await createUser('lain@example.com');
    const flour = await createFlour();

    await createPurchase(first.id, flour.id, 'req-1');
    await createPurchase(second.id, flour.id, 'req-1');
    await createPurchase(first.id, flour.id);
    await createPurchase(first.id, flour.id);

    expect(await db.transaction.count()).toBe(4);
  });

  it('menolak menghapus user yang punya transaksi', async () => {
    const user = await createUser();
    const flour = await createFlour();
    await createPurchase(user.id, flour.id);

    await expect(db.user.delete({ where: { id: user.id } })).rejects.toThrow();
  });
});

describe('relasi StockMovement dan fitur stok lama', () => {
  it('tetap menjalankan stok awal, in, out, dan adjustment', async () => {
    const flour = await createFlour();
    for (const [type, quantity] of [
      ['in', 5],
      ['out', 3],
      ['adjustment', 20],
    ] as const) {
      await ingredientServices.createStockMovement({
        ingredientId: flour.id,
        type,
        quantity,
      });
    }

    const movements = await ingredientServices.listMovements(flour.id);
    const saved = await ingredientServices.getIngredientById(flour.id);

    expect(movements).toHaveLength(4);
    expect(movements.every((m) => m.transactionItemId === null)).toBe(true);
    expect(saved.stock.toNumber()).toBe(20);
  });

  it('menolak dua movement untuk satu item transaksi', async () => {
    const user = await createUser();
    const flour = await createFlour();
    const purchase = await createPurchase(user.id, flour.id);
    const itemId = purchase.items[0].id;
    await createPurchaseMovement(flour.id, itemId);

    await expect(
      createPurchaseMovement(flour.id, itemId)
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('mempertahankan movement saat transaksi dihapus', async () => {
    const user = await createUser();
    const flour = await createFlour();
    const purchase = await createPurchase(user.id, flour.id);
    const movement = await createPurchaseMovement(
      flour.id,
      purchase.items[0].id
    );

    await db.transaction.delete({ where: { id: purchase.id } });

    expect(await db.transactionItem.count()).toBe(0);
    const saved = await db.stockMovement.findUniqueOrThrow({
      where: { id: movement.id },
    });
    expect(saved.transactionItemId).toBeNull();
  });
});

describe('penghapusan bahan baku', () => {
  it('mempertahankan nama dan satuan pada riwayat transaksi', async () => {
    const user = await createUser();
    const flour = await createFlour();
    const purchase = await createPurchase(user.id, flour.id);
    await createPurchaseMovement(flour.id, purchase.items[0].id);

    await ingredientServices.deleteIngredient(flour.id);

    const item = await db.transactionItem.findUniqueOrThrow({
      where: { id: purchase.items[0].id },
    });
    expect(item).toMatchObject({
      ingredientId: null,
      itemName: 'Tepung terigu',
      unit: 'kg',
    });
    expect(await db.transaction.count()).toBe(1);
    // Perilaku lama: riwayat stok ikut terhapus bersama bahannya.
    expect(await db.stockMovement.count()).toBe(0);
  });
});

describe('RISIKO yang sudah ada: stok tertimpa', () => {
  // Test ini membuktikan masalah pada createStockMovement yang lama.
  // Setelah diperbaiki, hasil yang benar adalah 17.
  it('kehilangan tambahan pembelian saat penyesuaian berjalan bersamaan', async () => {
    const flour = await createFlour(); // stok 10
    let manualMovement: Promise<unknown> = Promise.resolve();

    await db.$transaction(async (tx) => {
      // Pembelian +5 belum di-commit.
      await tx.ingredient.update({
        where: { id: flour.id },
        data: { stock: { increment: 5 } },
      });
      // Penyesuaian manual +2 membaca stok lama (10), lalu menunggu.
      manualMovement = ingredientServices.createStockMovement({
        ingredientId: flour.id,
        type: 'in',
        quantity: 2,
      });
      await new Promise((resolve) => setTimeout(resolve, 500));
    });
    await manualMovement;

    const saved = await ingredientServices.getIngredientById(flour.id);
    expect(saved.stock.toNumber()).toBe(12);
  });
});
