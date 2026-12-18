import { Prisma, db } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import type {
  ProductInput,
  ProductUpdateInput,
  RecipeInput,
} from '../types/product.js';

export const listProducts = async () => {
  return db.product.findMany({
    orderBy: { name: 'asc' },
    include: {
      recipe: {
        include: {
          ingredients: {
            include: { ingredient: { select: { code: true, name: true, unit: true, unitPrice: true } } },
          },
          additionalCosts: true,
        },
      },
    },
  });
};

export const getProductById = async (id: string) => {
  const item = await db.product.findUnique({
    where: { id },
    include: {
      recipe: {
        include: {
          ingredients: {
            include: { ingredient: { select: { code: true, name: true, unit: true, unitPrice: true } } },
          },
          additionalCosts: true,
        },
      },
    },
  });
  if (!item) throw new ApiError(404, 'Produk tidak ditemukan');
  return item;
};

export const createProduct = async (input: ProductInput) => {
  return db.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        name: input.name,
        category: input.category,
        price: input.price,
        recipe: {
          create: {
            yieldQuantity: input.recipe.yieldQuantity,
            yieldUnit: input.recipe.yieldUnit,
            ingredients: {
              create: input.recipe.ingredients.map((i) => ({
                ingredientId: i.ingredientId,
                quantity: i.quantity,
              })),
            },
            additionalCosts: {
              create: input.recipe.additionalCosts.map((c) => ({
                name: c.name,
                amount: c.amount,
              })),
            },
          },
        },
      },
      include: {
        recipe: {
          include: {
            ingredients: {
              include: { ingredient: { select: { code: true, name: true, unit: true, unitPrice: true } } },
            },
            additionalCosts: true,
          },
        },
      },
    });
    return product;
  });
};

const getRecipeUpdateData = (recipe: Partial<RecipeInput>) => {
  return {
    yieldQuantity: recipe.yieldQuantity,
    yieldUnit: recipe.yieldUnit,
  };
};

export const updateProduct = async (id: string, input: ProductUpdateInput) => {
  const existing = await db.product.findUnique({
    where: { id },
    include: { recipe: true },
  });
  if (!existing) throw new ApiError(404, 'Produk tidak ditemukan');

  return db.$transaction(async (tx) => {
    const product = await tx.product.update({
      where: { id },
      data: {
        name: input.name,
        category: input.category,
        price: input.price,
      },
    });

    if (input.recipe) {
      // Update resep jika ada.
      if (existing.recipe) {
        await tx.recipe.update({
          where: { id: existing.recipe.id },
          data: getRecipeUpdateData(input.recipe),
        });

        if (input.recipe.ingredients) {
          // Hapus bahan lama lalu buat ulang (paling sederhana & aman).
          await tx.recipeIngredient.deleteMany({
            where: { recipeId: existing.recipe.id },
          });
          await tx.recipeIngredient.createMany({
            data: input.recipe.ingredients.map((i) => ({
              recipeId: existing.recipe!.id,
              ingredientId: i.ingredientId,
              quantity: i.quantity,
            })),
          });
        }

        if (input.recipe.additionalCosts) {
          await tx.costComponent.deleteMany({
            where: { recipeId: existing.recipe.id },
          });
          await tx.costComponent.createMany({
            data: input.recipe.additionalCosts.map((c) => ({
              recipeId: existing.recipe!.id,
              name: c.name,
              amount: c.amount,
            })),
          });
        }
      }
    }

    return tx.product.findUnique({
      where: { id },
      include: {
        recipe: {
          include: {
            ingredients: {
              include: { ingredient: { select: { code: true, name: true, unit: true, unitPrice: true } } },
            },
            additionalCosts: true,
          },
        },
      },
    });
  });
};

export const deleteProduct = async (id: string) => {
  const item = await db.product.findUnique({ where: { id } });
  if (!item) throw new ApiError(404, 'Produk tidak ditemukan');

  await db.product.delete({ where: { id } }); // cascade ke recipe/ingredients/costs
  return { id };
};
