import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';
import { PrismaClient, Prisma } from '../../generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL!;
// Koneksi dikunci ke UTC: Prisma mengirim jam dalam UTC tanpa penanda zona,
// sehingga kolom TIMESTAMPTZ bergeser jika zona waktu database bukan UTC.
const adapter = new PrismaPg({ connectionString, options: '-c timezone=UTC' });
export const db = new PrismaClient({ adapter });
export { Prisma };
