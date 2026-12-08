import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { db } from '../src/config/db.js';
import { signAccessToken } from '../src/utils/tokens.js';
import { cleanDatabase, createFlour, createUser, stockOf } from './helpers.js';

let cookie: string;

const cookieFor = (id: string) =>
  `accessToken=${signAccessToken({ id, role: 'user' })}`;

const today = new Date().toISOString().slice(0, 10);

const api = (method: 'get' | 'post' | 'put' | 'delete', path: string) =>
  request(app)[method](`/api/v1${path}`).set('Cookie', cookie);

const body = (extra: object) => ({
  requestId: 'r1',
  date: today,
  category: 'Kue',
  ...extra,
});

const create = async (extra: object) =>
  (await api('post', '/transactions').send(body(extra))).body;

const remove = (id: string) => api('delete', `/transactions/${id}`);

const line = (ingredientId: string, quantity = 5) => ({
  ingredientId,
  quantity,
  unitPrice: 1000,
});

const buy = (items: object[]) => create({ type: 'pembelian-bahan', items });

const item = { itemName: 'Kue', unit: 'pcs', quantity: 2, unitPrice: 5000 };
const sell = () =>
  create({ type: 'penjualan', paymentStatus: 'lunas', items: [item] });

const move = (id: string, type: string, quantity: number) =>
  api('post', `/ingredients/${id}/movements`).send({ type, quantity });

const deletedAt = async (id: string) =>
  (await db.transaction.findUniqueOrThrow({ where: { id } })).deletedAt;

const reversals = () =>
  db.stockMovement.findMany({ where: { note: 'Pembatalan pembelian' } });

beforeEach(async () => {
  await cleanDatabase();
  cookie = cookieFor((await createUser()).id);
});

afterAll(async () => {
  await cleanDatabase();
  await db.$disconnect();
});

describe('DELETE /transactions/:id', () => {
  it.each([
    ['penjualan', { type: 'penjualan', paymentStatus: 'lunas' }],
    ['pengeluaran', { type: 'pengeluaran' }],
  ])('%s: disembunyikan, data tetap, stok tetap', async (_name, extra) => {
    const flour = await createFlour();
    const saved = await create({ ...extra, items: [item] });
    const res = await remove(saved.id);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: saved.id });
    expect((await api('get', '/transactions')).body.pagination.total).toBe(0);
    expect((await api('get', `/transactions/${saved.id}`)).status).toBe(404);
    expect(await deletedAt(saved.id)).not.toBeNull();
    expect(await db.transactionItem.count()).toBe(1);
    expect(await stockOf(flour.id)).toBe(10);
  });

  it('tidak lagi dihitung dashboard', async () => {
    const saved = await sell();
    const sold = async () =>
      (await api('get', '/dashboard')).body.kpi.productsSold;

    expect(await sold()).toBe(2);
    await remove(saved.id);
    expect(await sold()).toBe(0);
  });

  it('pembelian yang sudah diedit: stok dikurangi jumlah terbaru', async () => {
    const flour = await createFlour(); // 10
    const saved = await buy([line(flour.id, 5)]); // 15
    await api('put', `/transactions/${saved.id}`).send({
      type: 'pembelian-bahan',
      date: today,
      category: 'Kue',
      updatedAt: saved.updatedAt,
      items: [line(flour.id, 8)],
    }); // 18

    expect((await remove(saved.id)).status).toBe(200);
    expect(await stockOf(flour.id)).toBe(10);
    expect(
      (await reversals()).map((m) => [m.type, m.quantity.toNumber()])
    ).toEqual([['out', 8]]);
    // Catatan pembelian asli tidak diubah.
    expect(
      await db.stockMovement.count({
        where: { transactionItemId: saved.items[0].id },
      })
    ).toBe(1);
  });

  it('stok tidak cukup: 400 dan semuanya batal', async () => {
    const flour = await createFlour();
    const butter = await createFlour('MTG', 1);
    const saved = await buy([line(butter.id), line(flour.id)]); // 6, 15
    await move(flour.id, 'out', 12); // 3

    const res = await remove(saved.id);

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('menghapus pembelian ini');
    expect(await stockOf(butter.id)).toBe(6);
    expect(await stockOf(flour.id)).toBe(3);
    expect(await deletedAt(saved.id)).toBeNull();
    expect(await reversals()).toHaveLength(0);
  });

  it.each([
    [
      'sudah disesuaikan manual',
      (id: string) => move(id, 'adjustment', 12).then(() => {}),
    ],
    [
      'satuan bahan diganti',
      async (id: string) => {
        await db.ingredient.update({ where: { id }, data: { unit: 'gram' } });
      },
    ],
  ])('%s: 409, tidak ada yang berubah', async (_name, change) => {
    const flour = await createFlour();
    const saved = await buy([line(flour.id)]);
    await change(flour.id);
    const before = await stockOf(flour.id);

    const res = await remove(saved.id);

    expect(res.status).toBe(409);
    expect(await stockOf(flour.id)).toBe(before);
    expect(await deletedAt(saved.id)).toBeNull();
  });

  it('bahan sudah dihapus: boleh, bahan lain tetap dikurangi', async () => {
    const flour = await createFlour();
    const butter = await createFlour('MTG', 1);
    const saved = await buy([line(flour.id), line(butter.id)]);
    await db.ingredient.delete({ where: { id: flour.id } });

    expect((await remove(saved.id)).status).toBe(200);
    expect(await stockOf(butter.id)).toBe(1);
  });

  it('sesudah dihapus: edit 404 dan kirim ulang requestId 409', async () => {
    const flour = await createFlour();
    const saved = await buy([line(flour.id)]);
    await remove(saved.id);

    const edit = await api('put', `/transactions/${saved.id}`).send({
      type: 'pembelian-bahan',
      date: today,
      category: 'Kue',
      updatedAt: saved.updatedAt,
      items: [line(flour.id, 8)],
    });
    const resend = await api('post', '/transactions').send(
      body({ type: 'pembelian-bahan', items: [line(flour.id)] })
    );

    expect(edit.status).toBe(404);
    expect(resend.status).toBe(409);
    expect(await stockOf(flour.id)).toBe(10);
    expect(await db.transaction.count()).toBe(1);
  });

  it('lima hapus bersamaan: stok dikurangi sekali', async () => {
    const flour = await createFlour();
    const saved = await buy([line(flour.id)]);
    const results = await Promise.all(
      Array.from({ length: 5 }, () => remove(saved.id))
    );

    expect(results.map((r) => r.status).sort()).toEqual([
      200, 404, 404, 404, 404,
    ]);
    expect(await stockOf(flour.id)).toBe(10);
    expect(await reversals()).toHaveLength(1);
  });

  it('hapus bersamaan dengan edit: stok kembali tepat', async () => {
    const flour = await createFlour();
    const saved = await buy([line(flour.id)]);
    const [edit, removal] = await Promise.all([
      api('put', `/transactions/${saved.id}`).send({
        type: 'pembelian-bahan',
        date: today,
        category: 'Kue',
        updatedAt: saved.updatedAt,
        items: [line(flour.id, 8)],
      }),
      remove(saved.id),
    ]);

    expect([200, 404]).toContain(edit.status);
    expect(removal.status).toBe(200);
    expect(await stockOf(flour.id)).toBe(10);
  });

  it('milik orang lain 404, tanpa login 401', async () => {
    const saved = await sell();
    const other = await createUser('lain@example.com');

    const stranger = await remove(saved.id).set('Cookie', cookieFor(other.id));
    const anonymous = await remove(saved.id).set('Cookie', '');

    expect(stranger.status).toBe(404);
    expect(anonymous.status).toBe(401);
    expect(await deletedAt(saved.id)).toBeNull();
  });
});
