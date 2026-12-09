import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { db } from '../src/config/db.js';
import { signAccessToken } from '../src/utils/tokens.js';
import { cleanDatabase, createFlour, createUser, stockOf } from './helpers.js';

let cookie: string;

const cookieFor = (id: string) =>
  `accessToken=${signAccessToken({ id, role: 'user' })}`;

const create = async (body: object) =>
  (
    await request(app)
      .post('/api/v1/transactions')
      .set('Cookie', cookie)
      .send({ requestId: 'r1', date: '2026-12-07', category: 'Kue', ...body })
  ).body;

const put = (
  saved: { id: string; updatedAt: string; type: string },
  body: object,
  auth = cookie
) =>
  request(app)
    .put(`/api/v1/transactions/${saved.id}`)
    .set('Cookie', auth)
    .send({
      type: saved.type,
      date: '2026-12-07',
      category: 'Kue',
      updatedAt: saved.updatedAt,
      ...body,
    });

const line = (ingredientId: string, quantity = 5, unitPrice = 1000) => ({
  ingredientId,
  quantity,
  unitPrice,
});

const buy = (items: object[]) => create({ type: 'pembelian-bahan', items });

const move = (id: string, type: string, quantity: number) =>
  request(app)
    .post(`/api/v1/ingredients/${id}/movements`)
    .set('Cookie', cookie)
    .send({ type, quantity });

const corrections = () =>
  db.stockMovement.findMany({
    where: { note: 'Koreksi pembelian' },
    select: { ingredientId: true, type: true, quantity: true, date: true },
  });

beforeEach(async () => {
  await cleanDatabase();
  cookie = cookieFor((await createUser()).id);
});

afterAll(async () => {
  await cleanDatabase();
  await db.$disconnect();
});

describe('PUT /transactions/:id — penjualan', () => {
  const item = {
    itemName: 'Chiffon',
    unit: 'loyang',
    quantity: 3,
    unitPrice: 85000,
  };
  const sale = () =>
    create({ type: 'penjualan', paymentStatus: 'menunggu', items: [item] });

  it('mengganti isi, menghitung total, dan tidak menyentuh stok', async () => {
    const flour = await createFlour();
    const saved = await sale();
    const res = await put(saved, {
      paymentStatus: 'lunas',
      customerName: 'Sari',
      items: [item, { ...item, itemName: 'Nastar', quantity: 1 }],
    });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      paymentStatus: 'lunas',
      customerName: 'Sari',
      totalAmount: '340000',
      createdAt: saved.createdAt,
    });
    expect(res.body.items.map((i: { itemName: string }) => i.itemName)).toEqual(
      ['Chiffon', 'Nastar']
    );
    expect(res.body.updatedAt).not.toBe(saved.updatedAt);
    expect(await db.transactionItem.count()).toBe(2);
    expect(await stockOf(flour.id)).toBe(10);
  });

  it('mengubah transaksi tidak mengubah source', async () => {
    const saved = await create({
      type: 'penjualan',
      paymentStatus: 'menunggu',
      source: 'voice',
      items: [item],
    });
    const res = await put(saved, { paymentStatus: 'lunas', items: [item] });

    expect(res.status).toBe(200);
    expect(res.body.source).toBe('voice');
  });

  it('menolak data usang (409) tanpa mengubah apa pun', async () => {
    const saved = await sale();
    await put(saved, { paymentStatus: 'lunas', items: [item] });
    const res = await put(saved, {
      paymentStatus: 'menunggu',
      items: [item],
    });

    expect(res.status).toBe(409);
    const now = await db.transaction.findUniqueOrThrow({
      where: { id: saved.id },
    });
    expect(now.paymentStatus).toBe('lunas');
  });

  it('menolak ganti jenis, input salah, dan milik orang lain', async () => {
    const saved = await sale();
    const other = await createUser('lain@example.com');
    const body = { paymentStatus: 'lunas', items: [item] };

    expect(
      (await put(saved, { type: 'pengeluaran', items: [item] })).status
    ).toBe(409);
    expect((await put(saved, { ...body, items: [] })).status).toBe(422);
    expect((await put(saved, body, cookieFor(other.id))).status).toBe(404);
    expect((await put(saved, body, '')).status).toBe(401);
  });
});

describe('PUT /transactions/:id — stok pembelian', () => {
  it('menerapkan hanya selisih dan mencatat koreksi', async () => {
    const flour = await createFlour(); // 10
    const saved = await buy([line(flour.id, 5)]); // 15

    const up = await put(saved, { items: [line(flour.id, 8)] });
    expect(await stockOf(flour.id)).toBe(18);

    await put(up.body, { items: [line(flour.id, 2)] });
    expect(await stockOf(flour.id)).toBe(12);

    expect(
      (await corrections()).map((c) => [c.type, c.quantity.toNumber()])
    ).toEqual([
      ['in', 3],
      ['out', 6],
    ]);
    // Koreksi memakai tanggal transaksi, sama seperti pembelian asli.
    expect(
      (await corrections()).every(
        (c) => c.date.toISOString().slice(0, 10) === '2026-12-07'
      )
    ).toBe(true);
    // Catatan pembelian asli tetap terhubung ke itemnya.
    expect(
      await db.stockMovement.count({
        where: { transactionItemId: saved.items[0].id },
      })
    ).toBe(1);
  });

  it('ubah harga saja tidak mengubah stok', async () => {
    const flour = await createFlour();
    const saved = await buy([line(flour.id)]);
    const res = await put(saved, { items: [line(flour.id, 5, 2000)] });

    expect(res.body.totalAmount).toBe('10000');
    expect(await stockOf(flour.id)).toBe(15);
    expect(await corrections()).toHaveLength(0);
  });

  it('ganti bahan: lama dikurangi, baru ditambah', async () => {
    const flour = await createFlour();
    const butter = await createFlour('MTG', 1);
    const saved = await buy([line(flour.id)]);
    const res = await put(saved, { items: [line(butter.id)] });

    expect(res.status).toBe(200);
    expect(await stockOf(flour.id)).toBe(10);
    expect(await stockOf(butter.id)).toBe(6);
  });

  it('stok tidak cukup: 400 dan semuanya batal', async () => {
    const flour = await createFlour();
    const butter = await createFlour('MTG', 1);
    const saved = await buy([line(butter.id), line(flour.id)]); // 6, 15
    await move(flour.id, 'out', 12); // 3

    const res = await put(saved, {
      items: [line(butter.id, 9), line(flour.id, 1)],
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('Tepung terigu');
    expect(await stockOf(butter.id)).toBe(6);
    expect(await stockOf(flour.id)).toBe(3);
    expect(await corrections()).toHaveLength(0);
    const now = await db.transaction.findUniqueOrThrow({
      where: { id: saved.id },
    });
    expect(now.totalAmount.toNumber()).toBe(10000);
  });

  it('sesudah penyesuaian: jumlah ditolak, harga tetap boleh', async () => {
    const flour = await createFlour();
    const saved = await buy([line(flour.id)]);
    await move(flour.id, 'adjustment', 12);

    const rejected = await put(saved, { items: [line(flour.id, 3)] });
    expect(rejected.status).toBe(409);
    expect(await stockOf(flour.id)).toBe(12);

    const allowed = await put(saved, { items: [line(flour.id, 5, 2000)] });
    expect(allowed.status).toBe(200);
    expect(await stockOf(flour.id)).toBe(12);
  });

  it.each([
    [
      'bahan sudah dihapus',
      (id: string) => db.ingredient.delete({ where: { id } }),
    ],
    [
      'satuan bahan diganti',
      (id: string) =>
        db.ingredient.update({ where: { id }, data: { unit: 'gram' } }),
    ],
  ])('%s: 409', async (_name, change) => {
    const flour = await createFlour();
    const butter = await createFlour('MTG', 1);
    const saved = await buy([line(flour.id)]);
    await change(flour.id);

    const res = await put(saved, { items: [line(butter.id)] });

    expect(res.status).toBe(409);
    expect(await stockOf(butter.id)).toBe(1);
  });

  it('lima edit bersamaan: selisih diterapkan sekali', async () => {
    const flour = await createFlour();
    const saved = await buy([line(flour.id)]); // 15
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        put(saved, { items: [line(flour.id, 8)] })
      )
    );

    expect(results.map((r) => r.status).sort()).toEqual([
      200, 409, 409, 409, 409,
    ]);
    expect(await stockOf(flour.id)).toBe(18);
  });
});
