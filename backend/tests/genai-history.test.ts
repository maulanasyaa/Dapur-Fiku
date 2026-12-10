import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import app from '../src/app.js';
import { db } from '../src/config/db.js';
import { signAccessToken } from '../src/utils/tokens.js';
import { cleanDatabase, createUser } from './helpers.js';

let userId: string;
let cookie: string;
let otherCookie: string;

const cookieFor = (id: string) =>
  `accessToken=${signAccessToken({ id, role: 'user' })}`;

const aiReply = {
  summary: 'Bu, selama Oktober 2026 penjualan Rp50.000.',
  source: 'gemini',
  model: 'gemini-test',
  fallback_reason: null,
  facts: { total_penjualan_idr: 50000 },
  prompt: 'Periode: Oktober 2026 ...',
  llm_output: 'Bu, selama Oktober 2026 penjualan Rp50.000.',
  generated_at: '2026-10-31T09:00:00+00:00',
};

const mockAi = (status: number, body: unknown) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(body), { status }))
  );

const summarize = (auth = cookie) =>
  request(app)
    .post('/api/v1/ai/summary')
    .set('Cookie', auth)
    .send({ periodLabel: 'Oktober 2026', startDate: '2026-10-01', endDate: '2026-10-31' });

const history = (auth = cookie) =>
  request(app).get('/api/v1/ai/summary/history').set('Cookie', auth);

beforeAll(async () => {
  await cleanDatabase();
  const user = await createUser();
  userId = user.id;
  cookie = cookieFor(userId);
  otherCookie = cookieFor((await createUser('lain@example.com')).id);

  await db.transaction.create({
    data: {
      userId,
      type: 'penjualan',
      date: new Date('2026-10-05'),
      category: 'Uji',
      totalAmount: 50000,
      items: {
        create: [{ itemName: 'nastar', quantity: 1, unit: 'jar', unitPrice: 50000 }],
      },
    },
  });
});

afterEach(async () => {
  vi.unstubAllGlobals();
  await db.genAiHistory.deleteMany();
});

afterAll(async () => {
  await cleanDatabase();
  await db.$disconnect();
});

describe('riwayat Gen AI tersimpan ke database', () => {
  it('menyimpan permintaan dan respons ringkasan yang berhasil', async () => {
    mockAi(200, aiReply);

    const res = await summarize();

    expect(res.status).toBe(200);
    const rows = await db.genAiHistory.findMany({ where: { userId } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      feature: 'summary',
      status: 'success',
      prompt: aiReply.prompt,
      response: aiReply.summary,
      llmOutput: aiReply.llm_output,
      source: 'gemini',
      model: 'gemini-test',
      fallbackReason: null,
      errorMessage: null,
    });
    expect(rows[0].createdAt).toBeInstanceOf(Date);
    expect(rows[0].request).toMatchObject({
      periodLabel: 'Oktober 2026',
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      transactions: [{ transaction_type: 'penjualan', item_name: 'nastar', price_idr: 50000 }],
    });
  });

  it('menyimpan permintaan yang gagal beserta pesan errornya', async () => {
    mockAi(500, { detail: 'boom' });

    const res = await summarize();

    expect(res.status).toBe(502);
    const [row] = await db.genAiHistory.findMany({ where: { userId } });
    expect(row).toMatchObject({
      status: 'error',
      errorMessage: 'Layanan AI sedang bermasalah',
      response: null,
    });
  });

  it('riwayat bisa ditampilkan kembali, hanya milik pengguna sendiri', async () => {
    mockAi(200, aiReply);
    await summarize();

    const mine = await history();
    expect(mine.status).toBe(200);
    expect(mine.body).toHaveLength(1);
    expect(mine.body[0]).toMatchObject({ response: aiReply.summary, status: 'success' });
    expect(mine.body[0].createdAt).toBeTruthy();

    const others = await history(otherCookie);
    expect(others.status).toBe(200);
    expect(others.body).toEqual([]);
  });
});
