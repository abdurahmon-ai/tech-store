import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, shareReplay, tap, throwError, timeout } from 'rxjs';
import {
  CATEGORIES,
  PAGE_SIZE,
  Product,
  ProductListResponse,
  ProductQuery,
  SortOption,
} from '../models/product.model';
import { FALLBACK_PRODUCTS } from '../data/fallback-products';

const BASE_URL = 'https://dummyjson.com';
const SELECT_FIELDS =
  'id,title,description,category,price,discountPercentage,rating,stock,brand,thumbnail,images';
const REQUEST_TIMEOUT = 6000;

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly sourceState = signal<'api' | 'fallback'>('api');
  private catalog$: Observable<Product[]> | null = null;

  readonly source = this.sourceState.asReadonly();

  search(query: ProductQuery): Observable<ProductListResponse> {
    return this.getCatalog().pipe(map((products) => this.applyQuery(products, query)));
  }

  getById(id: number): Observable<Product> {
    return this.getCatalog().pipe(
      map((products) => {
        const product = products.find((item) => item.id === id);
        if (!product) {
          throw new Error('Товар не найден. Возможно, ссылка устарела.');
        }
        return product;
      }),
    );
  }

  private getCatalog(): Observable<Product[]> {
    if (!this.catalog$) {
      const params = new HttpParams().set('limit', '0').set('select', SELECT_FIELDS);
      this.catalog$ = this.http.get<ProductListResponse>(`${BASE_URL}/products`, { params }).pipe(
        timeout(REQUEST_TIMEOUT),
        map((response) =>
          (response.products ?? []).filter((product) =>
            CATEGORIES.some((category) => category.slug === product.category),
          ),
        ),
        tap(() => this.sourceState.set('api')),
        catchError(() => {
          this.sourceState.set('fallback');
          return of(FALLBACK_PRODUCTS);
        }),
        shareReplay(1),
      );
    }
    return this.catalog$;
  }

  private applyQuery(products: Product[], query: ProductQuery): ProductListResponse {
    const page = Math.max(1, query.page ?? 1);
    let list = [...products];

    if (query.category) {
      list = list.filter((product) => product.category === query.category);
    }

    const text = query.search?.trim().toLowerCase();
    if (text) {
      const terms = text.split(/\s+/).filter(Boolean);
      list = list.filter((product) => {
        const haystack =
          `${product.title} ${product.description} ${product.brand ?? ''} ${product.category}`.toLowerCase();
        return terms.every((term) => haystack.includes(term));
      });
    }

    list = this.sortLocally(list, query.sortBy ?? 'default');
    const total = list.length;
    const skip = (page - 1) * PAGE_SIZE;
    return {
      products: list.slice(skip, skip + PAGE_SIZE),
      total,
      skip,
      limit: PAGE_SIZE,
    };
  }

  private sortLocally(list: Product[], sortBy: SortOption): Product[] {
    switch (sortBy) {
      case 'price-asc':
        return [...list].sort((a, b) => a.price - b.price);
      case 'price-desc':
        return [...list].sort((a, b) => b.price - a.price);
      case 'rating':
        return [...list].sort((a, b) => b.rating - a.rating);
      case 'discount':
        return [...list].sort((a, b) => b.discountPercentage - a.discountPercentage);
      default:
        return list;
    }
  }
}
