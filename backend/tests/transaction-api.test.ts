import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { db } from '../src/config/db.js';
import { signAccessToken } from '../src/utils/tokens.js';
import { cleanDatabase, createFlour, createUser, stockOf } from './helpers.js';

let cookie: string;
let userId: string;

const cookieFor = (id: string) =>
  `accessToken=${signAccessToken({ id, role: 'user' })}`;

const post = (body: object, auth = cookie) =>
  request(app).post('/api/v1/transactions').set('Cookie', auth).send(body);

const sale = (extra: object = {}) => ({
  requestId: 'jual-1',
  type: 'penjualan',
  date: '2026-12-07',
  category: 'Kue',
  paymentStatus: 'menunggu',
  customerName: 'Budi',
  items: [
    { itemName: 'Chiffon', unit: 'loyang', quantity: 3, unitPrice: 85000 },
  ],
  ...extra,
});

const purchase = (ingredientId: string, extra: object = {}) => ({
  requestId: 'beli-1',
  type: 'pembelian-bahan',
  date: '2026-12-05',
  category: 'Bahan pokok',
  items: [{ ingredientId, quantity: 5, unitPrice: 15000 }],
  ...extra,
});

const countAll = async () => ({
  transactions: await db.transaction.count(),
  items: await db.transactionItem.count(),
  purchaseMovements: await db.stockMovement.count({
    where: { transactionItemId: { not: null } },
  }),
});

beforeEach(async () => {
  await cleanDatabase();
  userId = (await createUser()).id;
  cookie = cookieFor(userId);
});

afterAll(async () => {
  await cleanDatabase();
  await db.$disconnect();
});

describe('POST /transactions — menyimpan', () => {
  it('menyimpan penjualan tanpa mengubah stok', async () => {
    const flour = await createFlour();
    const res = await post(sale());

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      userId,
      type: 'penjualan',
      paymentStatus: 'menunggu',
      customerName: 'Budi',
      source: 'manual',
      totalAmount: '255000',
    });
    expect(res.body.items[0].ingredientId).toBeNull();
    expect(await stockOf(flour.id)).toBe(10);
  });

  it('menyimpan source voice saat dikirim', async () => {
    const res = await post(sale({ source: 'voice' }));

    expect(res.status).toBe(201);
    expect(res.body.source).toBe('voice');
  });

  it('menolak source yang tidak dikenal', async () => {
    const res = await post(sale({ source: 'suara' }));

    expect(res.status).toBe(422);
  });

  it('menyimpan pembelian: nama & satuan dari bahan, stok bertambah', async () => {
    const flour = await createFlour();
    const res = await post(
      purchase(flour.id, {
        paymentStatus: 'lunas',
        items: [
          {
            ingredientId: flour.id,
            itemName: 'Nama palsu',
            unit: 'gram',
            quantity: 5,
            unitPrice: 15000,
          },
        ],
      })
    );

    expect(res.status).toBe(201);
    expect(res.body.paymentStatus).toBeNull();
    expect(res.body.items[0]).toMatchObject({
      itemName: 'Tepung terigu',
      unit: 'kg',
    });
    expect(await stockOf(flour.id)).toBe(15);

    const movement = await db.stockMovement.findUniqueOrThrow({
      where: { transactionItemId: res.body.items[0].id },
    });
    expect(movement.type).toBe('in');
    expect(movement.date.toISOString()).toBe('2026-12-05T00:00:00.000Z');
    // K5: harga bahan tidak ikut berubah.
    const saved = await db.ingredient.findUniqueOrThrow({
      where: { id: flour.id },
    });
    expect(saved.unitPrice.toNumber()).toBe(12000);
  });

  it('menyimpan pengeluaran tanpa status bayar', async () => {
    const res = await post({
      requestId: 'keluar-1',
      type: 'pengeluaran',
      date: '2026-12-07',
      category: 'Operasional',
      customerName: 'diabaikan',
      items: [{ itemName: 'Gas', unit: 'tabung', quantity: 1, unitPrice: 0 }],
    });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      paymentStatus: null,
      customerName: null,
      totalAmount: '0',
    });
  });

  it('menyimpan banyak item dan menghitung total sendiri', async () => {
    const flour = await createFlour();
    const butter = await createFlour('MTG', 1);
    const res = await post(
      purchase(flour.id, {
        totalAmount: 1, // total kiriman client harus diabaikan
        userId: 'orang-lain',
        items: [
          { ingredientId: flour.id, quantity: 0.1, unitPrice: 0.2 },
          { ingredientId: butter.id, quantity: 2, unitPrice: 65000 },
          { ingredientId: flour.id, quantity: 0.2, unitPrice: 0.1 },
        ],
      })
    );

    expect(res.status).toBe(201);
    expect(res.body.totalAmount).toBe('130000.04');
    expect(res.body.userId).toBe(userId);
    expect(await stockOf(flour.id)).toBe(10.3);
    expect(await stockOf(butter.id)).toBe(3);
    expect(await countAll()).toEqual({
      transactions: 1,
      items: 3,
      purchaseMovements: 3,
    });
  });
});

describe('POST /transactions — urutan item', () => {
  const names = Array.from({ length: 12 }, (_, i) => `Item ${12 - i}`);
  const body = sale({
    items: names.map((itemName) => ({
      itemName,
      unit: 'pcs',
      quantity: 1,
      unitPrice: 1000,
    })),
  });
  const namesOf = (items: { itemName: string }[]) =>
    items.map((item) => item.itemName);

  it('menyimpan dan mengembalikan item sesuai urutan input', async () => {
    const res = await post(body);

    expect(namesOf(res.body.items)).toEqual(names);
    expect(
      res.body.items.map((i: { sortOrder: number }) => i.sortOrder)
    ).toEqual(names.map((_, i) => i));
  });

  it('tetap berurutan setelah baris di database berpindah', async () => {
    const first = await post(body);
    // UPDATE memindahkan baris secara fisik; tanpa orderBy urutannya berubah.
    await db.transactionItem.update({
      where: { id: first.body.items[0].id },
      data: { unit: 'pcs' },
    });
    const res = await post(body);

    expect(res.status).toBe(200);
    expect(namesOf(res.body.items)).toEqual(names);
  });
});

describe('POST /transactions — ditolak', () => {
  const item = { itemName: 'Kue', unit: 'pcs', quantity: 1, unitPrice: 1000 };

  it.each([
    ['tanpa requestId', { requestId: undefined }],
    ['tanpa tanggal', { date: undefined }],
    ['tanggal tidak valid', { date: '2026-13-40' }],
    ['kategori kosong', { category: '  ' }],
    ['jenis tidak dikenal', { type: 'hibah' }],
    ['penjualan tanpa status bayar', { paymentStatus: undefined }],
    ['tanpa item', { items: [] }],
    ['lebih dari 50 item', { items: Array(51).fill(item) }],
    ['jumlah nol', { items: [{ ...item, quantity: 0 }] }],
    ['jumlah berupa teks', { items: [{ ...item, quantity: '1' }] }],
    ['harga negatif', { items: [{ ...item, unitPrice: -1 }] }],
    ['3 angka desimal', { items: [{ ...item, quantity: 0.125 }] }],
    ['nama item kosong', { items: [{ ...item, itemName: '' }] }],
  ])('%s', async (_name, change) => {
    const res = await post(sale(change));

    expect(res.status).toBe(422);
    expect(res.body.details.length).toBeGreaterThan(0);
    expect(await db.transaction.count()).toBe(0);
  });

  it('pembelian tanpa ingredientId', async () => {
    const res = await post(purchase('x', { items: [item] }));
    expect(res.status).toBe(422);
  });

  it('total melebihi batas kolom', async () => {
    const res = await post(
      sale({ items: [{ ...item, quantity: 100000, unitPrice: 1000000 }] })
    );
    expect(res.status).toBe(400);
    expect(await db.transaction.count()).toBe(0);
  });

  it('tanpa login', async () => {
    const res = await post(sale(), '');
    expect(res.status).toBe(401);
  });
});

describe('POST /transactions — semua batal jika gagal', () => {
  it('bahan tidak terdaftar: tidak ada yang tersimpan', async () => {
    const flour = await createFlour();
    const res = await post(
      purchase(flour.id, {
        items: [
          { ingredientId: flour.id, quantity: 5, unitPrice: 1 },
          { ingredientId: 'tidak-ada', quantity: 1, unitPrice: 1 },
        ],
      })
    );

    expect(res.status).toBe(404);
    expect(await stockOf(flour.id)).toBe(10);
    expect((await countAll()).transactions).toBe(0);
  });

  it('gagal saat menambah stok item kedua: item pertama ikut batal', async () => {
    const flour = await createFlour();
    const full = await createFlour('PNH', 9_999_999_999);
    const res = await post(
      purchase(flour.id, {
        items: [
          { ingredientId: flour.id, quantity: 5, unitPrice: 1 },
          { ingredientId: full.id, quantity: 5, unitPrice: 1 }, // melebihi kolom
        ],
      })
    );

    expect(res.status).toBe(500);
    expect(await stockOf(flour.id)).toBe(10);
    expect(await countAll()).toEqual({
      transactions: 0,
      items: 0,
      purchaseMovements: 0,
    });
  });
});

describe('POST /transactions — requestId', () => {
  it('request ulang yang sama: transaksi lama, stok tetap', async () => {
    const flour = await createFlour();
    const first = await post(purchase(flour.id));
    const second = await post(purchase(flour.id));

    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(second.body.id).toBe(first.body.id);
    expect(await stockOf(flour.id)).toBe(15);
    expect(await countAll()).toEqual({
      transactions: 1,
      items: 1,
      purchaseMovements: 1,
    });
  });

  it('urutan item berbeda dianggap isi berbeda: 409', async () => {
    const items = [
      { itemName: 'A', unit: 'pcs', quantity: 1, unitPrice: 10 },
      { itemName: 'B', unit: 'pcs', quantity: 2, unitPrice: 20 },
    ];
    await post(sale({ items }));
    const res = await post(sale({ items: [...items].reverse() }));

    expect(res.status).toBe(409);
  });

  it('kirim ulang pembelian banyak item tidak menggandakan stok', async () => {
    const flour = await createFlour();
    const butter = await createFlour('MTG', 1);
    const body = purchase(flour.id, {
      items: [
        { ingredientId: butter.id, quantity: 2, unitPrice: 65000 },
        { ingredientId: flour.id, quantity: 5, unitPrice: 15000 },
        { ingredientId: flour.id, quantity: 1, unitPrice: 15000 },
      ],
    });
    const first = await post(body);
    const retries = [await post(body), await post(body)];

    expect(retries.map((r) => r.status)).toEqual([200, 200]);
    expect(retries.map((r) => r.body.items)).toEqual([
      first.body.items,
      first.body.items,
    ]);
    expect(await stockOf(flour.id)).toBe(16);
    expect(await stockOf(butter.id)).toBe(3);
    expect(await countAll()).toEqual({
      transactions: 1,
      items: 3,
      purchaseMovements: 3,
    });
  });

  it.each([
    ['tanggal', { date: '2026-12-06' }],
    ['kategori', { category: 'Lain' }],
    ['keterangan', { description: 'baru' }],
    ['status bayar', { paymentStatus: 'lunas' }],
    ['pelanggan', { customerName: 'Sari' }],
    [
      'jumlah item',
      {
        items: [
          {
            itemName: 'Chiffon',
            unit: 'loyang',
            quantity: 4,
            unitPrice: 85000,
          },
        ],
      },
    ],
  ])('%s berbeda: 409', async (_name, change) => {
    await post(sale());
    const res = await post(sale(change));

    expect(res.status).toBe(409);
    expect(await db.transaction.count()).toBe(1);
  });

  it('requestId sama milik user lain tetap disimpan', async () => {
    const other = await createUser('lain@example.com');
    await post(sale());
    const res = await post(sale(), cookieFor(other.id));

    expect(res.status).toBe(201);
    expect(res.body.userId).toBe(other.id);
  });

  it('lima request identik bersamaan: hanya satu yang tersimpan', async () => {
    const flour = await createFlour();
    const results = await Promise.all(
      Array.from({ length: 5 }, () => post(purchase(flour.id)))
    );

    expect(results.map((r) => r.status).sort()).toEqual([
      200, 200, 200, 200, 201,
    ]);
    expect(new Set(results.map((r) => r.body.id)).size).toBe(1);
    expect(await stockOf(flour.id)).toBe(15);
    expect((await countAll()).purchaseMovements).toBe(1);
  });
});

describe('transaksi dan stok bersamaan', () => {
  const move = (id: string, type: string, quantity: number) =>
    request(app)
      .post(`/api/v1/ingredients/${id}/movements`)
      .set('Cookie', cookie)
      .send({ type, quantity });

  it('pembelian, in, dan out bersamaan menghasilkan stok yang tepat', async () => {
    const flour = await createFlour(); // 10
    const results = await Promise.all([
      post(purchase(flour.id, { requestId: 'a' })), // +5
      post(purchase(flour.id, { requestId: 'b' })), // +5
      move(flour.id, 'in', 2),
      move(flour.id, 'out', 3),
      move(flour.id, 'in', 4),
    ]);

    expect(results.every((r) => r.status === 201)).toBe(true);
    expect(await stockOf(flour.id)).toBe(23);
  });

  it('dua pembelian dengan urutan bahan terbalik tidak saling kunci', async () => {
    const flour = await createFlour();
    const butter = await createFlour('MTG', 1);
    const items = [flour, butter].map(({ id }) => ({
      ingredientId: id,
      quantity: 1,
      unitPrice: 1,
    }));
    const results = await Promise.all([
      post(purchase(flour.id, { requestId: 'a', items })),
      post(purchase(flour.id, { requestId: 'b', items: [...items].reverse() })),
    ]);

    expect(results.map((r) => r.status)).toEqual([201, 201]);
    expect(await stockOf(flour.id)).toBe(12);
    expect(await stockOf(butter.id)).toBe(3);
  });

  it('dua pengeluaran stok bersamaan tidak membuat stok minus', async () => {
    const flour = await createFlour(); // 10
    const results = await Promise.all([
      move(flour.id, 'out', 8),
      move(flour.id, 'out', 8),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 400]);
    expect(await stockOf(flour.id)).toBe(2);
    // Yang ditolak tidak meninggalkan catatan movement.
    expect(await db.stockMovement.count({ where: { type: 'out' } })).toBe(1);
  });

  it('adjustment mengganti stok dengan angka baru', async () => {
    const flour = await createFlour();
    const res = await move(flour.id, 'adjustment', 7);

    expect(res.status).toBe(201);
    expect(await stockOf(flour.id)).toBe(7);
  });
});
