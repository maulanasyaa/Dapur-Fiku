import { z } from 'zod';

const recipeIngredientSchema = z.object({
  ingredientId: z.string('Pilih bahan baku').min(1),
  quantity: z.number('Jumlah harus angka').positive('Jumlah harus lebih dari 0'),
});

const costComponentSchema = z.object({
  name: z.string('Nama biaya wajib diisi').trim().min(1),
  amount: z.number('Nominal harus angka').min(0),
});

const recipeSchema = z.object({
  yieldQuantity: z.number('Hasil produksi harus angka').positive(),
  yieldUnit: z.string('Satuan hasil wajib diisi').trim().min(1),
  ingredients: z.array(recipeIngredientSchema).min(1, 'Minimal 1 bahan'),
  additionalCosts: z.array(costComponentSchema).default([]),
});

export const createProductSchema = z.object({
  body: z.object({
    name: z.string('Nama produk wajib diisi').trim().min(1),
    category: z.string('Kategori wajib diisi').trim().min(1),
    price: z.number('Harga jual harus angka').min(0),
    recipe: recipeSchema,
  }),
});

const recipeUpdateSchema = z.object({
  yieldQuantity: z.number().positive().optional(),
  yieldUnit: z.string().trim().min(1).optional(),
  ingredients: z.array(recipeIngredientSchema).min(1).optional(),
  additionalCosts: z.array(costComponentSchema).optional(),
});

export const updateProductSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z
    .object({
      name: z.string().trim().min(1).optional(),
      category: z.string().trim().min(1).optional(),
      price: z.number().min(0).optional(),
      recipe: recipeUpdateSchema.optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Minimal satu field untuk diubah',
    }),
});
