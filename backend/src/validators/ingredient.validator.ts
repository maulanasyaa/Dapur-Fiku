import { z } from 'zod';

const movementTypeEnum = z.enum(['in', 'out', 'adjustment']);

export const createIngredientSchema = z.object({
  body: z.object({
    code: z
      .string('Kode tidak valid')
      .trim()
      .max(20, 'Kode maksimal 20 karakter')
      .optional(),
    name: z.string('Nama wajib diisi').trim().min(1, 'Nama wajib diisi'),
    category: z.string('Kategori wajib diisi').trim().min(1),
    unit: z.string('Satuan wajib diisi').trim().min(1),
    unitPrice: z.number('Harga satuan harus angka').min(0).default(0),
    minimumStock: z.number('Stok minimum harus angka').min(0).default(0),
    stock: z.number('Stok awal harus angka').min(0).default(0),
  }),
});

export const updateIngredientSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z
    .object({
      code: z.string().trim().min(1).optional(),
      name: z.string().trim().min(1).optional(),
      category: z.string().trim().min(1).optional(),
      unit: z.string().trim().min(1).optional(),
      unitPrice: z.number().min(0).optional(),
      minimumStock: z.number().min(0).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Minimal satu field untuk diubah',
    }),
});

export const createMovementSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    type: movementTypeEnum,
    quantity: z.number('Jumlah harus angka').refine((q) => q > 0, {
      message: 'Jumlah harus lebih dari 0',
    }),
    note: z.string().trim().max(500).optional(),
    date: z.iso.datetime().optional(),
  }),
});
