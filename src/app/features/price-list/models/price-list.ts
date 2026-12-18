export interface PriceListEntry {
  ID?: number;
  id?: number;
  product_id: number;
  cost?: number;
  price: number;
  effective_at?: string;
  EffectiveAt?: string;
  is_active?: boolean;
  IsActive?: boolean;
}

export interface CreatePriceListEntry {
  product_id: number;
  cost?: number;
  price?: number;
}
