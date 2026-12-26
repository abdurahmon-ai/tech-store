export interface Product {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  discountPercentage: number;
  rating: number;
  stock: number;
  brand?: string;
  thumbnail: string;
  images: string[];
}

export interface ProductListResponse {
  products: Product[];
  total: number;
  skip: number;
  limit: number;
}

export interface ProductQuery {
  search?: string;
  category?: string;
  sortBy?: SortOption;
  page?: number;
}

export type SortOption = 'default' | 'price-asc' | 'price-desc' | 'rating' | 'discount';

export const SORT_LABELS: Record<SortOption, string> = {
  default: 'По умолчанию',
  'price-asc': 'Сначала дешевле',
  'price-desc': 'Сначала дороже',
  rating: 'По рейтингу',
  discount: 'По скидке',
};

export const SORT_OPTIONS: readonly SortOption[] = [
  'default',
  'price-asc',
  'price-desc',
  'rating',
  'discount',
];

export const PAGE_SIZE = 12;

export interface Category {
  slug: string;
  name: string;
}

export const CATEGORIES: readonly Category[] = [
  { slug: 'smartphones', name: 'Смартфоны' },
  { slug: 'laptops', name: 'Ноутбуки' },
  { slug: 'tablets', name: 'Планшеты' },
  { slug: 'mobile-accessories', name: 'Аксессуары' },
  { slug: 'mens-watches', name: 'Часы' },
  { slug: 'sunglasses', name: 'Очки' },
];

export function categoryName(slug: string): string {
  return CATEGORIES.find((category) => category.slug === slug)?.name ?? slug;
}

export function finalPrice(product: Product): number {
  return Math.round(product.price * (1 - product.discountPercentage / 100) * 100) / 100;
}

const PRICE_FORMATTER = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
});

export function formatPrice(value: number): string {
  return PRICE_FORMATTER.format(value);
}
