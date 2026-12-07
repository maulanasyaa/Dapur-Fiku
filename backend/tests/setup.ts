// Arahkan semua test ke database test, bukan database development.
// URL diambil dari TEST_DATABASE_URL, atau DATABASE_URL dengan akhiran "_test".
import 'dotenv/config';

const url = new URL(process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL!);
if (!url.pathname.endsWith('_test')) url.pathname += '_test';

process.env.DATABASE_URL = url.href;
process.env.NODE_ENV = 'test';
