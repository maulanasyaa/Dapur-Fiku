import { Prisma, db } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import type {
  IngredientInput,
  IngredientUpdateInput,
  StockMovementInput,
} from '../types/ingredient.js';

export const listIngredients = async () => {
  const items = await db.ingredient.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { movements: true } } },
  });
  return items;
};

/** Kode otomatis berikutnya: BB-001, BB-002, … */
export async function nextIngredientCode(): Promise<string> {
  const rows = await db.ingredient.findMany({
    where: { code: { startsWith: 'BB-' } },
    select: { code: true },
  });
  let max = 0;
  for (const { code } of rows) {
    const m = /^BB-(\d+)$/.exec(code);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `BB-${String(max + 1).padStart(3, '0')}`;
}

export const getIngredientById = async (id: string) => {
  const item = await db.ingredient.findUnique({
    where: { id },
    include: {
      movements: { orderBy: { date: 'desc' }, take: 50 },
    },
  });
  if (!item) throw new ApiError(404, 'Bahan baku tidak ditemukan');
  return item;
};

export const createIngredient = async (input: IngredientInput) => {
  // Kode otomatis bila tidak diberikan: BB-001, BB-002, …
  const code = input.code ?? (await nextIngredientCode());
  const exists = await db.ingredient.findUnique({
    where: { code },
  });
  if (exists) throw new ApiError(409, 'Kode bahan baku sudah terpakai');

  const stock = input.stock ?? 0;
  const initialMovement = stock > 0 ? [{ type: 'adjustment' as const, quantity: stock }] : [];

  return db.$transaction(async (tx) => {
    const created = await tx.ingredient.create({
      data: {
        code,
        name: input.name,
        category: input.category,
        unit: input.unit,
        unitPrice: input.unitPrice,
        stock,
        minimumStock: input.minimumStock,
      },
    });

    if (initialMovement.length > 0) {
      await tx.stockMovement.create({
        data: {
          ingredientId: created.id,
          type: 'adjustment',
          quantity: stock,
          note: 'Stok awal',
        },
      });
    }

    return created;
  });
};

export const updateIngredient = async (
  id: string,
  input: IngredientUpdateInput
) => {
  const item = await db.ingredient.findUnique({ where: { id } });
  if (!item) throw new ApiError(404, 'Bahan baku tidak ditemukan');

  if (input.code && input.code !== item.code) {
    const exists = await db.ingredient.findUnique({
      where: { code: input.code },
    });
    if (exists) throw new ApiError(409, 'Kode bahan baku sudah terpakai');
  }

  return db.ingredient.update({ where: { id }, data: input });
};

export const deleteIngredient = async (id: string) => {
  const item = await db.ingredient.findUnique({ where: { id } });
  if (!item) throw new ApiError(404, 'Bahan baku tidak ditemukan');

  // RecipeIngredient memakai onDelete Restrict: hapus akan gagal di level
  // database. Dicek lebih dulu agar pesan ke pengguna jelas (409, bukan 500).
  const usedIn = await db.recipeIngredient.findMany({
    where: { ingredientId: id },
    select: { recipe: { select: { product: { select: { name: true } } } } },
    take: 3,
  });
  if (usedIn.length > 0) {
    const names = usedIn.map((row) => row.recipe.product.name).join(', ');
    throw new ApiError(
      409,
      `Bahan baku masih dipakai di resep: ${names}. Hapus bahan dari resep dulu.`
    );
  }

  await db.ingredient.delete({ where: { id } });
  return { id };
};

// Stok dihitung oleh database (atomik), bukan dari nilai yang dibaca sebelumnya,
// agar perubahan yang berjalan bersamaan tidak saling menimpa.
export const applyStockChange = async (
  tx: Prisma.TransactionClient,
  { ingredientId: id, type, quantity }: StockMovementInput
) => {
  if (type === 'out') {
    // Syarat "stok cukup" dicek dalam satu perintah dengan pengurangannya.
    const { count } = await tx.ingredient.updateMany({
      where: { id, stock: { gte: quantity } },
      data: { stock: { decrement: quantity } },
    });
    if (count === 0) throw new ApiError(400, 'Stok tidak mencukupi');
    return;
  }

  await tx.ingredient.update({
    where: { id },
    data: { stock: type === 'in' ? { increment: quantity } : quantity },
  });
};

export const createStockMovement = async (input: StockMovementInput) => {
  const ingredient = await db.ingredient.findUnique({
    where: { id: input.ingredientId },
  });
  if (!ingredient) throw new ApiError(404, 'Bahan baku tidak ditemukan');

  const movement = await db.$transaction(async (tx) => {
    await applyStockChange(tx, input);

    return tx.stockMovement.create({
      data: {
        ingredientId: input.ingredientId,
        type: input.type,
        quantity: input.quantity,
        note: input.note,
        date: input.date ? new Date(input.date) : new Date(),
      },
      include: {
        ingredient: { select: { code: true, name: true, unit: true } },
      },
    });
  });

  return movement;
};

export const listMovements = async (ingredientId?: string) => {
  return db.stockMovement.findMany({
    where: ingredientId ? { ingredientId } : undefined,
    orderBy: { date: 'desc' },
    include: {
      ingredient: { select: { code: true, name: true, unit: true } },
    },
    take: 100,
  });
};
