// Tipe khusus untuk fitur HPP dan menu
// Menyamakan bentuk data dengan response API BE /products.

export interface Product {
  id: string;
  name: string;
  category: string;
  /** Harga jual per unit (satuan hasil produksi). */
  price: number;
  recipe?: RecipeDetail;
}

export interface RecipeIngredient {
  /** Referensi ke ingredients.id. */
  ingredientId: string;
  quantity: number;
  /** Data bahan lengkap (sudah ter-resolve dari master). */
  ingredient?: {
    code: string;
    name: string;
    unit: string;
    unitPrice: number;
  };
}

export interface CostComponent {
  name: string;
  amount: number;
}

export interface RecipeDetail {
  id?: string;
  productId?: string;
  yieldQuantity: number;
  yieldUnit: string;
  ingredients: RecipeIngredient[];
  additionalCosts: CostComponent[];
}

// Data yang diterima ProductionWorksheet.
export interface ProductionWorksheetProps {
  product: Product;
  recipe: RecipeDetail;
}

// Data yang diterima ProductList.
export interface ProductListProps {
  products: Product[];
  selectedProductId: string;
  onSelectProduct: (product: Product) => void;
}
