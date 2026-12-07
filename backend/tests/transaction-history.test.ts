import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { db } from '../src/config/db.js';
import { signAccessToken } from '../src/utils/tokens.js';
import { cleanDatabase, createUser } from './helpers.js';

let userId: string;
let cookie: string;
let otherCookie: string;
let emptyCookie: string;
let otherTransactionId: string;

const cookieFor = (id: string) =>
  `accessToken=${signAccessToken({ id, role: 'user' })}`;

const get = (path: string, auth = cookie) =>
  request(app).get(`/api/v1/transactions${path}`).set('Cookie', auth);

const seed = (
  owner: string,
  name: string,
  date: string,
  type = 'penjualan',
  createdAt = new Date()
) =>
  db.transaction.create({
    data: {
      userId: owner,
      requestId: name,
      type,
      date: new Date(date),
      category: 'Uji',
      description: name,
      totalAmount: 1000,
      createdAt,
      // Sengaja disimpan terbalik: urutan harus berasal dari sortOrder.
      items: {
        create: [2, 0, 1].map((sortOrder) => ({
          itemName: `item-${sortOrder}`,
          unit: 'pcs',
          quantity: 1,
          unitPrice: 1000,
          sortOrder,
        })),
      },
    },
  });

const namesOf = (body: { data: { description: string }[] }) =>
  body.data.map((t) => t.description);

// Semua test hanya membaca, jadi data cukup dibuat sekali.
beforeAll(async () => {
  await cleanDatabase();
  userId = (await createUser()).id;
  const other = await createUser('lain@example.com');
  const empty = await createUser('kosong@example.com');
  cookie = cookieFor(userId);
  otherCookie = cookieFor(other.id);
  emptyCookie = cookieFor(empty.id);

  await seed(userId, 'jan', '2026-01-10');
  await seed(userId, 'feb', '2026-02-10', 'pembelian-bahan');
  await seed(userId, 'mar-pagi', '2026-03-10', 'pengeluaran', new Date(1000));
  await seed(userId, 'mar-sore', '2026-03-10', 'penjualan', new Date(2000));
  otherTransactionId = (await seed(other.id, 'rahasia', '2026-02-10')).id;
});

afterAll(async () => {
  await cleanDatabase();
  await db.$disconnect();
});

describe('GET /transactions', () => {
  it('mengembalikan milik sendiri, terbaru dulu, dengan default 10', async () => {
    const res = await get('');

    expect(res.status).toBe(200);
    expect(namesOf(res.body)).toEqual(['mar-sore', 'mar-pagi', 'feb', 'jan']);
    expect(res.body.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 4,
      totalPages: 1,
    });
    expect(res.body.data[0]).toMatchObject({
      totalAmount: '1000',
      items: [
        { itemName: 'item-0' },
        { itemName: 'item-1' },
        { itemName: 'item-2' },
      ],
    });
    expect(res.body.data[0]).not.toHaveProperty('userId');
    expect(res.body.data[0]).not.toHaveProperty('requestId');
  });

  it('membagi halaman tanpa tumpang tindih', async () => {
    const first = await get('?limit=3');
    const second = await get('?limit=3&page=2');
    const beyond = await get('?limit=3&page=9');

    expect(namesOf(first.body)).toEqual(['mar-sore', 'mar-pagi', 'feb']);
    expect(namesOf(second.body)).toEqual(['jan']);
    expect(second.body.pagination).toEqual({
      page: 2,
      limit: 3,
      total: 4,
      totalPages: 2,
    });
    expect(beyond.body.data).toEqual([]);
  });

  it.each([
    [
      'rentang, batas ikut',
      'startDate=2026-01-10&endDate=2026-02-10',
      ['feb', 'jan'],
    ],
    ['hanya startDate', 'startDate=2026-03-10', ['mar-sore', 'mar-pagi']],
    ['hanya endDate', 'endDate=2026-01-10', ['jan']],
    ['satu jenis', 'type=pembelian-bahan', ['feb']],
    ['dua jenis', 'type=pembelian-bahan&type=pengeluaran', ['mar-pagi', 'feb']],
    ['jenis dan tanggal', 'type=penjualan&startDate=2026-02-01', ['mar-sore']],
  ])('filter %s', async (_name, query, expected) => {
    const res = await get(`?${query}`);

    expect(namesOf(res.body)).toEqual(expected);
    expect(res.body.pagination.total).toBe(expected.length);
  });

  it('mengabaikan userId kiriman client', async () => {
    const res = await get(`?userId=${userId}`, otherCookie);

    expect(namesOf(res.body)).toEqual(['rahasia']);
  });

  it('menangani data kosong', async () => {
    const res = await get('', emptyCookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      data: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });
  });

  it.each([
    'page=0',
    'page=-1',
    'page=1.5',
    'page=abc',
    'page=1000000000000',
    'limit=0',
    'limit=101',
    'startDate=10-01-2026',
    'endDate=2026-02-30',
    'startDate=2026-03-01&endDate=2026-02-01',
    'type=hibah',
    'type=penjualan&type=hibah',
  ])('menolak %s', async (query) => {
    const res = await get(`?${query}`);

    expect(res.status).toBe(422);
    expect(res.body.details.length).toBeGreaterThan(0);
  });

  it('menolak tanpa login', async () => {
    expect((await get('', '')).status).toBe(401);
  });
});

describe('GET /transactions/:id', () => {
  const ownId = async () => (await get('?limit=1')).body.data[0].id;

  it('mengembalikan detail dengan item sesuai sortOrder', async () => {
    const res = await get(`/${await ownId()}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ userId, description: 'mar-sore' });
    expect(res.body).not.toHaveProperty('requestId');
    expect(res.body.items.map((i: { itemName: string }) => i.itemName)).toEqual(
      ['item-0', 'item-1', 'item-2']
    );
  });

  it('menjawab 404 yang sama untuk ID tidak ada dan milik orang lain', async () => {
    const missing = await get('/tidak-ada');
    const foreign = await get(`/${otherTransactionId}`);

    expect(missing.status).toBe(404);
    expect(foreign.status).toBe(404);
    expect(foreign.body.message).toBe(missing.body.message);
  });

  it('menolak tanpa login', async () => {
    expect((await get(`/${otherTransactionId}`, '')).status).toBe(401);
  });
});
