export type ProductServiceItemMapped = {
  id: number;
  name: string;
  description?: string;
  unit_price: number;
  allow_quantity_selection?: boolean;
  min_quantity?: number;
  max_quantity?: number;
};

export const productService = {
  async getProductService(_id: number): Promise<ProductServiceItemMapped> {
    throw new Error("Product catalog is not available on the public form page.");
  },
};
