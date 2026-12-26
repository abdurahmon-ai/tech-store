export interface CartItem {
  productId: number;
  title: string;
  thumbnail: string;
  price: number;
  quantity: number;
  stock: number;
}

export interface CartTotals {
  count: number;
  subtotal: number;
  discount: number;
  total: number;
}

export interface CheckoutCustomer {
  name: string;
  email: string;
  phone: string;
  address: string;
  comment: string;
  delivery: DeliveryOption;
  payment: PaymentOption;
}

export type DeliveryOption = 'courier' | 'pickup';

export type PaymentOption = 'card' | 'cash';

export const DELIVERY_LABELS: Record<DeliveryOption, string> = {
  courier: 'Курьером (бесплатно от $500)',
  pickup: 'Самовывоз из пункта выдачи',
};

export const DELIVERY_PRICES: Record<DeliveryOption, number> = {
  courier: 15,
  pickup: 0,
};

export const FREE_DELIVERY_FROM = 500;

export const PAYMENT_LABELS: Record<PaymentOption, string> = {
  card: 'Банковской картой',
  cash: 'При получении',
};

export interface OrderLine {
  productId: number;
  title: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  createdAt: string;
  customer: CheckoutCustomer;
  lines: OrderLine[];
  totals: CartTotals & { delivery: number; grandTotal: number };
}
