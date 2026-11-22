// interface n types khusus hpp dan menu


export interface Product {
  id: number;
  name: string;
  category: string;
}

export interface RecipeIngredient {
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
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

// interface prodcut list
export interface ProductListProps {
  products: Product[];
  selectedProductId: number;
  onSelectProduct: (product: Product) => void;
}

// menentukan data yang harus diterima production worksheet
export interface ProductionWorksheetProps {
  product: Product;
  recipe: RecipeDetail;
}

// productlisg gtup: menerima data resep dari halaman utama bukan mengambil sediri dari file data
export interface ProductListProps {
  products: Product[];
  recipes: Record<number, RecipeDetail>;
  selectedProductId: number;
  onSelectProduct: (product: Product) => void;
}

// identifikasi bahan baku degan ada bahan baku sementara karena belum ada fitur bahan baku
export interface Ingredient {
  id: number;
  name: string;
  unit: string;
  unitPrice: number;
  stock: number;
}


