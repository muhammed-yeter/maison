export type DeliveryMethod = 'standard' | 'express';
export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Placed',
  processing: 'Being prepared',
  shipped: 'On its way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export interface ShippingAddress {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postcode: string;
  country: string;
}

export interface OrderLine {
  product_id: number | null;
  name: string;
  colour: string;
  size: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  image: string;
  image_fit_to_box?: boolean;
  sku?: string;
  variant_id?: number | null;
}

export interface OrderStatusEntry {
  status: OrderStatus;
  note: string;
  changed_at: string;
}

export interface Order {
  id: number;
  number: string;
  placed_at: string;
  user_id: number | null;
  email: string;
  lines: OrderLine[];
  subtotal: number;
  discount?: number;
  promo_code?: string | null;
  shipping: number;
  total: number;
  currency: string;
  delivery: DeliveryMethod;
  status: OrderStatus;
  status_changed_at?: string;
  history?: OrderStatusEntry[];
  ship_to: ShippingAddress;
  can_cancel?: boolean;
}

export interface OrderDraft {
  ship_to: ShippingAddress;
  delivery: DeliveryMethod;
  save_address: boolean;
  promo_code?: string;
}

export interface CreateOrderRequest {
  email: string;
  delivery: DeliveryMethod;
  ship_to: ShippingAddress;
  items: { product_id: number; colour: string; size: string; quantity: number }[];
  save_address: boolean;
  promo_code?: string;
}

export interface PromoCheck {
  code: string;
  description: string;
  kind: 'percent' | 'fixed';
  value: number;
  discount: number;
}
