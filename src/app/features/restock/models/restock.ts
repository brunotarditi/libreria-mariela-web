import { ProductData } from '@features/product/model/product';
import { Supplier } from '@features/supplier/model/supplier';

export interface RestockItem {
  id?: number;
  ID?: number;
  product_id?: number;
  product?: ProductData;
  custom_name?: string;
  quantity: number;
  estimated_cost?: number;
  checked?: boolean;
  is_checked?: boolean;
}

export interface RestockList {
  id?: number;
  ID?: number;
  title: string;
  status: string;
  supplier_id?: number;
  supplier?: Supplier;
  items: RestockItem[];
  created_at?: string;
  updated_at?: string;
}

export interface LowStockProduct {
  id?: number;
  ID?: number;
  product_id?: number;
  product?: ProductData;
  product_name?: string;
  sku?: string;
  current_stock?: number;
  min_stock?: number;
  minimum_stock?: number;
  suggested_quantity?: number;
  quantity_to_restock?: number;
  estimated_cost?: number;
}

export interface RestockItemRequest {
  id?: number;
  product_id?: number;
  custom_name?: string;
  quantity: number;
  estimated_cost?: number;
  checked?: boolean;
}

export interface CreateRestockListRequest {
  title: string;
  supplier_id?: number;
  items?: RestockItemRequest[];
}

export interface UpdateRestockListRequest {
  title: string;
  supplier_id?: number;
  items?: RestockItemRequest[];
}

export interface ConvertRestockToPurchaseRequest {
  supplier_id: number;
  payment_method: string;
}

export interface ConvertRestockToPurchaseResult {
  purchase?: {
    ID?: number;
    id?: number;
    items?: unknown[];
  };
  restock_list?: RestockList;
  skipped_custom_items_count?: number;
}
