import { db } from '../src/config/db.js';
import * as ingredientServices from '../src/services/ingredient.service.js';

export const cleanDatabase = async () => {
  const [{ name }] = await db.$queryRaw<
    { name: string }[]
  >`SELECT current_database() AS name`;
  // Pengaman: jangan pernah menghapus isi database development.
  if (!name.endsWith('_test')) throw new Error(`Bukan database test: ${name}`);

  await db.stockMovement.deleteMany();
  await db.transaction.deleteMany(); // item ikut terhapus (cascade)
  // Produk dulu: resep, bahan resep, dan biaya tambahan ikut terhapus (cascade)
  // sebelum Ingredient, karena RecipeIngredient → Ingredient memakai onDelete Restrict.
  await db.product.deleteMany();
  await db.ingredient.deleteMany();
  await db.user.deleteMany();
};

export const createUser = (email = 'tes@example.com') =>
  db.user.create({ data: { name: 'Tes', email, passwordHash: 'bukan-hash' } });

export const createFlour = (code = 'TPG', stock = 10) =>
  ingredientServices.createIngredient({
    code,
    name: 'Tepung terigu',
    category: 'Bahan pokok',
    unit: 'kg',
    unitPrice: 12000,
    minimumStock: 1,
    stock,
  });

export const stockOf = async (id: string) =>
  (await db.ingredient.findUniqueOrThrow({ where: { id } })).stock.toNumber();
