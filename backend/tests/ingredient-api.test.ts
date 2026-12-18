import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { db } from '../src/config/db.js';
import { signAccessToken } from '../src/utils/tokens.js';
import { cleanDatabase, createFlour, createUser, stockOf } from './helpers.js';

let cookie: string;

beforeEach(async () => {
  await cleanDatabase();
  const user = await createUser();
  cookie = `accessToken=${signAccessToken({ id: user.id, role: 'user' })}`;
});

afterAll(async () => {
  await cleanDatabase();
  await db.$disconnect();
});

describe('DELETE /ingredients/:id', () => {
  it('menghapus bahan yang tidak dipakai resep', async () => {
    const flour = await createFlour();

    const res = await request(app)
      .delete(`/api/v1/ingredients/${flour.id}`)
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: flour.id });
    expect(await db.ingredient.count()).toBe(0);
  });

  it('409 dengan nama menu saat bahan masih dipakai resep', async () => {
    const flour = await createFlour();
    await request(app)
      .post('/api/v1/products')
      .set('Cookie', cookie)
      .send({
        name: 'Brownies Mini',
        category: 'Camilan',
        price: 25000,
        recipe: {
          yieldQuantity: 4,
          yieldUnit: 'potong',
          ingredients: [{ ingredientId: flour.id, quantity: 2 }],
          additionalCosts: [],
        },
      });

    const res = await request(app)
      .delete(`/api/v1/ingredients/${flour.id}`)
      .set('Cookie', cookie);

    expect(res.status).toBe(409);
    expect(res.body.message).toContain('Brownies Mini');
    expect(await db.ingredient.count()).toBe(1);
  });

  it('404 untuk bahan yang tidak ada', async () => {
    const res = await request(app)
      .delete('/api/v1/ingredients/tidak-ada')
      .set('Cookie', cookie);

    expect(res.status).toBe(404);
  });
});

describe('POST /ingredients/:id/movements', () => {
  it('menambah stok untuk pergerakan masuk', async () => {
    const flour = await createFlour('TPG', 10);

    const res = await request(app)
      .post(`/api/v1/ingredients/${flour.id}/movements`)
      .set('Cookie', cookie)
      .send({ type: 'in', quantity: 5, note: 'Pembelian' });

    expect(res.status).toBe(201);
    expect(res.body.ingredient).toMatchObject({ name: 'Tepung terigu', unit: 'kg' });
    expect(await stockOf(flour.id)).toBe(15);
  });

  it('400 Stok tidak mencukupi saat stok keluar melebihi sisa', async () => {
    const flour = await createFlour('TPG', 2);

    const res = await request(app)
      .post(`/api/v1/ingredients/${flour.id}/movements`)
      .set('Cookie', cookie)
      .send({ type: 'out', quantity: 999 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Stok tidak mencukupi');
    expect(await stockOf(flour.id)).toBe(2);
  });

  it('penyesuaian menetapkan stok akhir', async () => {
    const flour = await createFlour('TPG', 10);

    const res = await request(app)
      .post(`/api/v1/ingredients/${flour.id}/movements`)
      .set('Cookie', cookie)
      .send({ type: 'adjustment', quantity: 3, note: 'Stock opname' });

    expect(res.status).toBe(201);
    expect(await stockOf(flour.id)).toBe(3);
  });
});
