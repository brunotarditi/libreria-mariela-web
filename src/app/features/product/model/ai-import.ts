export type AIImportAction = 'create' | 'update_price';
export type AIImportMode = 'full' | 'filter' | 'update_only';


export interface EditableAIParseItem extends AIParseItem {
  selected: boolean;
  sale_price: number;
}

export interface IndexedPreviewRow {
  row: EditableAIParseItem;
  index: number;
}

export interface ImportModeOption {
  value: AIImportMode;
  icon: string;
  label: string;
  description: string;
}

export interface AIParseOptions {
  defaultMargin?: number;
  mode?: AIImportMode;
  keywords?: string;
  pageRange?: string;
  userHint?: string;
}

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
  mode?: AIImportMode;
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
