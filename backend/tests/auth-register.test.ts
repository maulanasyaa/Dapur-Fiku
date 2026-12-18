import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { db } from '../src/config/db.js';
import { signAccessToken } from '../src/utils/tokens.js';
import { cleanDatabase } from './helpers.js';

const api = '/api/v1';

beforeAll(async () => {
  await cleanDatabase();
});

afterAll(async () => {
  await cleanDatabase();
  await db.$disconnect();
});

describe('registrasi & login menormalkan email', () => {
  it('register menyimpan email lowercase dan nama ter-trim', async () => {
    const res = await request(app).post(`${api}/auth/register`).send({
      name: '  Budi Santoso  ',
      email: '  Budi@Example.COM ',
      password: 'rahasia1',
    });

    expect(res.status).toBe(201);

    const user = await db.user.findUniqueOrThrow({
      where: { email: 'budi@example.com' },
    });
    expect(user.name).toBe('Budi Santoso');
    expect(user.email).toBe('budi@example.com');
  });

  it('login dengan email huruf besar berhasil', async () => {
    const res = await request(app).post(`${api}/auth/login`).send({
      email: 'BUDI@EXAMPLE.COM',
      password: 'rahasia1',
    });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ message: 'Login berhasil' });
    expect(res.headers['set-cookie']?.join('; ')).toContain('accessToken=');
  });

  it('register ulang dengan kapital berbeda ditolak 409', async () => {
    const res = await request(app).post(`${api}/auth/register`).send({
      name: 'Budi Lain',
      email: 'BUDI@example.com',
      password: 'rahasia1',
    });

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ message: 'Email sudah terdaftar' });
  });

  it('login dengan password kosong ditolak 422', async () => {
    const res = await request(app).post(`${api}/auth/login`).send({
      email: 'budi@example.com',
      password: '',
    });

    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({ message: 'Validasi gagal' });
  });

  it('register dengan nama > 50 karakter ditolak 422', async () => {
    const res = await request(app).post(`${api}/auth/register`).send({
      name: 'a'.repeat(51),
      email: 'panjang@example.com',
      password: 'rahasia1',
    });

    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({ message: 'Validasi gagal' });
  });

  it('update profil memakai nama ter-trim', async () => {
    const user = await db.user.findUniqueOrThrow({
      where: { email: 'budi@example.com' },
    });
    const cookie = `accessToken=${signAccessToken({ id: user.id, role: user.role })}`;

    const res = await request(app)
      .patch(`${api}/auth/me`)
      .set('Cookie', cookie)
      .send({ name: '  Budi Baru  ' });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'Budi Baru' });
  });
});
