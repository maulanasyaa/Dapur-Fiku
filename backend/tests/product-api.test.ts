import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { db } from '../src/config/db.js';
import { signAccessToken } from '../src/utils/tokens.js';
import { cleanDatabase, createFlour, createUser } from './helpers.js';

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

describe('POST /products — respons resep lengkap', () => {
  it('mengembalikan data bahan lengkap seperti listProducts', async () => {
    const flour = await createFlour();

    const res = await request(app)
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
          additionalCosts: [{ name: 'Kemasan', amount: 5000 }],
        },
      });

    expect(res.status).toBe(201);
    expect(res.body.recipe.ingredients[0].ingredient).toMatchObject({
      code: 'TPG',
      name: 'Tepung terigu',
      unit: 'kg',
      unitPrice: '12000',
    });
    expect(res.body.recipe.additionalCosts[0]).toMatchObject({
      name: 'Kemasan',
      amount: '5000',
    });
  });

  it('respons create konsisten dengan list', async () => {
    const flour = await createFlour();

    const created = await request(app)
      .post('/api/v1/products')
      .set('Cookie', cookie)
      .send({
        name: 'Es Teh',
        category: 'Minuman',
        price: 8000,
        recipe: {
          yieldQuantity: 10,
          yieldUnit: 'gelas',
          ingredients: [{ ingredientId: flour.id, quantity: 0.1 }],
          additionalCosts: [],
        },
      });

    const listed = await request(app)
      .get('/api/v1/products')
      .set('Cookie', cookie);

    expect(listed.status).toBe(200);
    expect(Object.keys(listed.body[0]).sort()).toEqual(
      Object.keys(created.body).sort()
    );
    expect(created.body.recipe.ingredients[0].ingredient).toEqual(
      listed.body[0].recipe.ingredients[0].ingredient
    );
  });
});

describe('PATCH /products/:id — harga jual', () => {
  it('memperbarui harga tanpa menghapus resep', async () => {
    const flour = await createFlour();
    const created = await request(app)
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
      .patch(`/api/v1/products/${created.body.id}`)
      .set('Cookie', cookie)
      .send({ price: 18000 });

    expect(res.status).toBe(200);
    expect(res.body.price).toBe('18000');
    expect(res.body.recipe.ingredients[0].ingredient.name).toBe(
      'Tepung terigu'
    );
  });

  it('404 untuk produk yang tidak ada', async () => {
    const res = await request(app)
      .patch('/api/v1/products/tidak-ada')
      .set('Cookie', cookie)
      .send({ price: 1000 });

    expect(res.status).toBe(404);
  });
});

describe('DELETE /products/:id', () => {
  it('menghapus produk beserta resep, bahan resep, dan biaya tambahan', async () => {
    const flour = await createFlour();
    const created = await request(app)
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
          additionalCosts: [{ name: 'Kemasan', amount: 5000 }],
        },
      });

    const res = await request(app)
      .delete(`/api/v1/products/${created.body.id}`)
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(await db.product.count()).toBe(0);
    expect(await db.recipe.count()).toBe(0);
    expect(await db.recipeIngredient.count()).toBe(0);
    expect(await db.costComponent.count()).toBe(0);
    // Bahan baku tidak ikut terhapus.
    expect(await db.ingredient.count()).toBe(1);
  });
});
