import { Injectable, computed, effect, signal } from '@angular/core';
import {
  CartItem,
  CartTotals,
  CheckoutCustomer,
  DELIVERY_PRICES,
  FREE_DELIVERY_FROM,
  Order,
  OrderLine,
} from '../models/cart.model';
import { Product, finalPrice } from '../models/product.model';

const STORAGE_KEY = 'tech-store.cart.v1';
const ORDERS_KEY = 'tech-store.orders.v1';
const LAST_ORDER_KEY = 'tech-store.last-order.v1';

function readArray<T>(key: string): T[] | null {
  if (typeof localStorage === 'undefined') {
    return null;
  }
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : null;
  } catch {
    return null;
  }
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const item = value as Partial<CartItem>;
  return (
    typeof item.productId === 'number' &&
    typeof item.title === 'string' &&
    typeof item.thumbnail === 'string' &&
    typeof item.price === 'number' &&
    typeof item.quantity === 'number' &&
    item.quantity > 0
  );
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly itemsState = signal<CartItem[]>(this.loadCart());
  private readonly drawerState = signal(false);
  private readonly lastOrderState = signal<Order | null>(this.loadLastOrder());

  readonly items = this.itemsState.asReadonly();
  readonly drawerOpen = this.drawerState.asReadonly();
  readonly lastOrder = this.lastOrderState.asReadonly();
  readonly isEmpty = computed(() => this.itemsState().length === 0);

  readonly totals = computed<CartTotals>(() => {
    const items = this.itemsState();
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = round(items.reduce((sum, item) => sum + item.price * item.quantity, 0));
    return { count, subtotal, discount: 0, total: subtotal };
  });

  constructor() {
    effect(() => {
      this.persist(STORAGE_KEY, this.itemsState());
    });
  }

  quantityOf(productId: number): number {
    return this.itemsState().find((item) => item.productId === productId)?.quantity ?? 0;
  }

  openDrawer(): void {
    this.drawerState.set(true);
  }

  closeDrawer(): void {
    this.drawerState.set(false);
  }

  toggleDrawer(): void {
    this.drawerState.update((open) => !open);
  }

  add(product: Product, quantity = 1): void {
    const max = Math.max(product.stock, 1);
    const price = finalPrice(product);
    const safeQuantity = Math.min(Math.max(quantity, 1), max);
    this.drawerState.set(true);
    this.itemsState.update((items) => {
      const existing = items.find((item) => item.productId === product.id);
      if (existing) {
        return items.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: Math.min(item.quantity + safeQuantity, max), price }
            : item,
        );
      }
      return [
        ...items,
        {
          productId: product.id,
          title: product.title,
          thumbnail: product.thumbnail,
          price,
          quantity: safeQuantity,
          stock: max,
        },
      ];
    });
  }

  setQuantity(productId: number, quantity: number): void {
    this.itemsState.update((items) =>
      items
        .map((item) =>
          item.productId === productId
            ? { ...item, quantity: Math.min(quantity, Math.max(item.stock, 1)) }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  increment(productId: number): void {
    const current = this.itemsState().find((item) => item.productId === productId);
    if (current) {
      this.setQuantity(productId, current.quantity + 1);
    }
  }

  decrement(productId: number): void {
    const current = this.itemsState().find((item) => item.productId === productId);
    if (current) {
      this.setQuantity(productId, current.quantity - 1);
    }
  }

  remove(productId: number): void {
    this.itemsState.update((items) => items.filter((item) => item.productId !== productId));
  }

  clear(): void {
    this.itemsState.set([]);
  }

  deliveryCost(delivery: CheckoutCustomer['delivery']): number {
    const base = DELIVERY_PRICES[delivery];
    if (delivery === 'courier' && this.totals().subtotal >= FREE_DELIVERY_FROM) {
      return 0;
    }
    return base;
  }

  placeOrder(customer: CheckoutCustomer): Order {
    const items = this.itemsState();
    const totals = this.totals();
    const delivery = this.deliveryCost(customer.delivery);
    const lines: OrderLine[] = items.map((item) => ({
      productId: item.productId,
      title: item.title,
      price: item.price,
      quantity: item.quantity,
    }));
    const order: Order = {
      id: `ORD-${Date.now().toString(36).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      customer,
      lines,
      totals: { ...totals, delivery, grandTotal: round(totals.total + delivery) },
    };
    const orders = (readArray<Order>(ORDERS_KEY) ?? []).filter(
      (item): item is Order => typeof item?.id === 'string',
    );
    this.persist(ORDERS_KEY, [order, ...orders].slice(0, 20));
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
      } catch {
        // ignore storage errors
      }
    }
    this.lastOrderState.set(order);
    this.clear();
    return order;
  }

  private loadCart(): CartItem[] {
    const stored = readArray<unknown>(STORAGE_KEY);
    return stored ? stored.filter(isCartItem) : [];
  }

  private loadLastOrder(): Order | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    try {
      const raw = localStorage.getItem(LAST_ORDER_KEY);
      if (!raw) {
        return null;
      }
      const value: unknown = JSON.parse(raw);
      return typeof (value as Order | null)?.id === 'string' ? (value as Order) : null;
    } catch {
      return null;
    }
  }

  private persist(key: string, value: unknown): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      return;
    }
  }
}
