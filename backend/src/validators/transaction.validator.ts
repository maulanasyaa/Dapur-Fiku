import { z } from 'zod';

const MAX_NUMBER = 9_999_999_999.99; // batas kolom Decimal(12,2)

const decimalNumber = (message: string) =>
  z
    .number(message)
    .max(MAX_NUMBER, 'Angka terlalu besar')
    .multipleOf(0.01, 'Maksimal 2 angka di belakang koma');

const quantity = decimalNumber('Jumlah harus angka').positive(
  'Jumlah harus lebih dari 0'
);
const unitPrice = decimalNumber('Harga satuan harus angka').min(
  0,
  'Harga satuan tidak boleh negatif'
);

const text = (label: string, max: number) =>
  z
    .string(`${label} wajib diisi`)
    .trim()
    .min(1, `${label} wajib diisi`)
    .max(max, `${label} maksimal ${max} karakter`);

const itemList = <T extends z.ZodType>(item: T) =>
  z
    .array(item, 'Item wajib diisi')
    .min(1, 'Minimal 1 item')
    .max(50, 'Maksimal 50 item');

// Item penjualan & pengeluaran: nama dan satuan diketik pengguna.
const freeItemSchema = z.object({
  itemName: text('Nama item', 100),
  unit: text('Satuan', 20),
  quantity,
  unitPrice,
});

// Item pembelian bahan: nama dan satuan diambil dari data bahan.
const ingredientItemSchema = z.object({
  ingredientId: text('Bahan baku', 100),
  quantity,
  unitPrice,
});

const commonFields = {
  requestId: text('requestId', 100),
  date: z.iso.date('Tanggal harus berformat YYYY-MM-DD'),
  category: text('Kategori', 50),
  description: z.string().trim().max(500, 'Maksimal 500 karakter').optional(),
};

// Field yang tidak terdaftar pada suatu jenis otomatis dibuang oleh Zod.
export const createTransactionSchema = z.object({
  body: z.discriminatedUnion(
    'type',
    [
      z.object({
        ...commonFields,
        type: z.literal('penjualan'),
        customerName: z.string().trim().max(100).optional(),
        paymentStatus: z.enum(
          ['lunas', 'menunggu'],
          'Status bayar harus lunas atau menunggu'
        ),
        items: itemList(freeItemSchema),
      }),
      z.object({
        ...commonFields,
        type: z.literal('pembelian-bahan'),
        items: itemList(ingredientItemSchema),
      }),
      z.object({
        ...commonFields,
        type: z.literal('pengeluaran'),
        items: itemList(freeItemSchema),
      }),
    ],
    'Jenis transaksi tidak dikenal'
  ),
});
