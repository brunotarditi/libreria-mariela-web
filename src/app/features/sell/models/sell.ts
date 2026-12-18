import { Customer } from '@features/customer/model/customer';
import { ProductData } from '@features/product/model/product';

export interface SellItem {
  id?: number;
  ID?: number;
  sell_id?: number;
  product_id: number;
  product?: ProductData;
  quantity: number;
  price: number;
  unit_cost?: number;
}

export interface Sell {
  id?: number;
  ID?: number;
  customer_id?: number | null;
  customer?: Customer | null;
  budget_id?: number | null;
  payment_method?: string;
  total: number;
  items: SellItem[];
  created_at?: string;
  CreatedAt?: string;
}

export interface CreateSellItemRequest {
  product_id: number;
  quantity: number;
  price?: number;
}

export interface CreateSellRequest {
  customer_id?: number | null;
  budget_id?: number | null;
  payment_method?: string;
  items: CreateSellItemRequest[];
}

export interface SellCartItem {
  product_id: number;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number;
  available_stock: number;
  subtotal: number;
}
