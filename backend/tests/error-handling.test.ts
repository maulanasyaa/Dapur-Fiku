import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { db } from '../src/config/db.js';
import { signAccessToken } from '../src/utils/tokens.js';
import { cleanDatabase, createFlour, createUser } from './helpers.js';

let cookie: string;
let flourId: string;

beforeAll(async () => {
  await cleanDatabase();
  const user = await createUser();
  flourId = (await createFlour()).id;
  cookie = `accessToken=${signAccessToken({ id: user.id, role: 'user' })}`;
});

afterAll(async () => {
  await cleanDatabase();
  await db.$disconnect();
});

const send = (method: 'get' | 'post' | 'patch', path: string, body?: object) =>
  request(app)[method](`/api/v1${path}`).set('Cookie', cookie).send(body);

describe('validasi gagal di semua endpoint menjawab 422', () => {
  it.each([
    ['post', '/auth/register'],
    ['post', '/auth/login'],
    ['post', '/ingredients'],
    ['patch', '/ingredients/abc'],
    ['post', '/ingredients/abc/movements'],
    ['post', '/products'],
    ['patch', '/products/abc'],
    ['post', '/transactions'],
  ] as const)('%s %s', async (method, path) => {
    const res = await send(method, path, {});

    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({
      success: false,
      message: 'Validasi gagal',
    });
    expect(res.body.details.length).toBeGreaterThan(0);
  });
});

describe('kode error lain tidak berubah', () => {
  it('401 tanpa login', async () => {
    const res = await request(app).get('/api/v1/ingredients');
    expect(res.status).toBe(401);
  });

  it('404 data tidak ditemukan', async () => {
    const res = await send('get', '/ingredients/tidak-ada');
    expect(res.status).toBe(404);
  });

  it('409 kode bahan sudah terpakai', async () => {
    const res = await send('post', '/ingredients', {
      code: 'TPG',
      name: 'Lain',
      category: 'Lain',
      unit: 'kg',
    });
    expect(res.status).toBe(409);
  });

  it('400 stok tidak mencukupi', async () => {
    const res = await send('post', `/ingredients/${flourId}/movements`, {
      type: 'out',
      quantity: 999,
    });
    expect(res.status).toBe(400);
  });
});
