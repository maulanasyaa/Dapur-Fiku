import { z } from 'zod';

const TRANSACTION_TYPES = [
  'penjualan',
  'pembelian-bahan',
  'pengeluaran',
] as const;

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
  note: z.string().trim().max(500, 'Maksimal 500 karakter').optional(),
});

// Item pembelian bahan: nama dan satuan diambil dari data bahan.
const ingredientItemSchema = z.object({
  ingredientId: text('Bahan baku', 100),
  quantity,
  unitPrice,
  note: z.string().trim().max(500, 'Maksimal 500 karakter').optional(),
});

const commonFields = {
  date: z.iso.date('Tanggal harus berformat YYYY-MM-DD'),
  category: text('Kategori', 50),
  description: z.string().trim().max(500, 'Maksimal 500 karakter').optional(),
  // Asal input: manual / voice. Default manual agar klien lama tetap jalan.
  source: z.enum(['manual', 'voice'], 'Sumber harus manual atau voice').default('manual'),
};

// Aturan isi transaksi sama untuk simpan baru dan edit; `extra` pembedanya.
// Field yang tidak terdaftar pada suatu jenis otomatis dibuang oleh Zod.
const transactionBody = <T extends z.ZodRawShape>(extra: T) =>
  z.discriminatedUnion(
    'type',
    [
      z.object({
        ...commonFields,
        ...extra,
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
        ...extra,
        type: z.literal('pembelian-bahan'),
        items: itemList(ingredientItemSchema),
      }),
      z.object({
        ...commonFields,
        ...extra,
        type: z.literal('pengeluaran'),
        items: itemList(freeItemSchema),
      }),
    ],
    'Jenis transaksi tidak dikenal'
  );

export const createTransactionSchema = z.object({
  body: transactionBody({ requestId: text('requestId', 100) }),
});

export const updateTransactionSchema = z.object({
  // updatedAt yang dibaca client, untuk menolak edit dari data usang.
  body: transactionBody({ updatedAt: z.iso.datetime('updatedAt wajib diisi') }),
});

const positiveInt = (label: string, max: number) =>
  z.coerce
    .number(`${label} harus angka`)
    .int(`${label} harus bilangan bulat`)
    .positive(`${label} harus lebih dari 0`)
    .max(max, `${label} maksimal ${max}`);

const filterDate = z.iso.date('Tanggal harus berformat YYYY-MM-DD').optional();

export const listTransactionsSchema = z.object({
  query: z
    .object({
      page: positiveInt('page', 100_000).default(1),
      limit: positiveInt('limit', 100).default(10),
      startDate: filterDate,
      endDate: filterDate,
      // Boleh diulang (?type=a&type=b) karena filter di UI bisa pilih beberapa.
      type: z
        .preprocess(
          (value) => (value === undefined ? value : [value].flat()),
          z.array(z.enum(TRANSACTION_TYPES, 'Jenis transaksi tidak dikenal'))
        )
        .optional(),
    })
    .refine(
      ({ startDate, endDate }) =>
        !startDate || !endDate || startDate <= endDate,
      { message: 'startDate tidak boleh melebihi endDate', path: ['startDate'] }
    ),
});
