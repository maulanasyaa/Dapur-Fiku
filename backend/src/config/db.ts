import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';
import { PrismaClient, Prisma } from '../../generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL!;
const adapter = new PrismaPg({ connectionString });
export const db = new PrismaClient({ adapter });
export { Prisma };
