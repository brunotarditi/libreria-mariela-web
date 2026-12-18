import { ProductData } from '@features/product/model/product';
import { Supplier } from '@features/supplier/model/supplier';

export interface PurchaseItem {
  id?: number;
  ID?: number;
  purchase_id?: number;
  product_id: number;
  product?: ProductData;
  quantity: number;
  cost: number;
  suggested_price?: number;
}

export interface Purchase {
  id?: number;
  ID?: number;
  supplier_id: number;
  supplier?: Supplier;
  invoice_number?: string;
  payment_method?: string;
  total: number;
  items: PurchaseItem[];
  created_at?: string;
  CreatedAt?: string;
}

export interface CreatePurchaseItemRequest {
  product_id: number;
  cost: number;
  quantity: number;
  sale_price?: number;
}

export interface CreatePurchaseRequest {
  supplier_id: number;
  invoice_number?: string;
  payment_method?: string;
  items: CreatePurchaseItemRequest[];
}
