export type AIImportAction = 'create' | 'update_price';

export interface AIParseItem {
  name: string;
  code: string;
  sku: string;
  description: string;
  brand_name: string;
  category_name: string;
  cost: number;
  profit_margin: number;
  suggested_price: number;
  existing_product_id: number | null;
  action: AIImportAction;
}

export interface AIParseResponse {
  source_type: string;
  default_margin: number;
  items: AIParseItem[];
  warnings: string[];
}

export interface AICommitItem {
  name: string;
  code: string;
  sku: string;
  description: string;
  brand_name: string;
  category_name: string;
  cost: number;
  profit_margin: number;
  sale_price: number;
  existing_product_id: number | null;
  action: AIImportAction;
}

export interface AICommitResponse {
  created_products: number;
  updated_prices: number;
  created_brands: number;
  created_categories: number;
}
