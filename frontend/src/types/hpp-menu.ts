// Tipe khusus untuk fitur HPP dan menu


export interface Product {
  id: number;
  name: string;
  category: string;
  /** Harga jual per unit (satuan hasil produksi). */
  price: number;
}

export interface RecipeIngredient {
  /** Referensi ke ingredients.id — harga/satuan dibaca dari master, bukan disalin. */
  ingredientId: number;
  quantity: number;
}

export interface CostComponent {
  name: string;
  amount: number;
}

export interface RecipeDetail {
  yieldQuantity: number;
  yieldUnit: string;
  ingredients: RecipeIngredient[];
  additionalCosts: CostComponent[];
}

// menentukan data yang harus diterima production worksheet
export interface ProductionWorksheetProps {
  product: Product;
  recipe: RecipeDetail;
}

// Menerima data resep dari halaman utama, bukan mengambil sendiri dari file data.
export interface ProductListProps {
  products: Product[];
  recipes: Record<number, RecipeDetail>;
  selectedProductId: number;
  onSelectProduct: (product: Product) => void;
}

// Bahan baku sementara — akan diganti ketika fitur bahan baku tersedia.
export interface Ingredient {
  id: number;
  name: string;
  unit: string;
  unitPrice: number;
  stock: number;
}


