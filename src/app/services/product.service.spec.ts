import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ProductService } from './product.service';
import { PAGE_SIZE, Product, ProductListResponse } from '../models/product.model';

function apiProduct(id: number, overrides: Partial<Product> = {}): Product {
  return {
    id,
    title: `Product ${id}`,
    description: 'Описание товара',
    category: 'smartphones',
    price: 100 + id,
    discountPercentage: 10,
    rating: 4.5,
    stock: 5,
    brand: 'Brand',
    thumbnail: 'thumb.jpg',
    images: ['thumb.jpg'],
    ...overrides,
  };
}

const API_PRODUCTS: Product[] = [
  apiProduct(1, { title: 'Alpha Phone', category: 'smartphones', price: 300, rating: 4.2, discountPercentage: 5 }),
  apiProduct(2, { title: 'Beta Laptop', category: 'laptops', price: 900, rating: 4.9, discountPercentage: 20 }),
  apiProduct(3, { title: 'Gamma Mascara', category: 'beauty', price: 10, rating: 2.5, discountPercentage: 0 }),
  apiProduct(4, { title: 'Delta Pad', category: 'tablets', price: 500, rating: 4.6, discountPercentage: 12 }),
];

function flushCatalog(httpMock: HttpTestingController, products: Product[] = API_PRODUCTS): void {
  const request = httpMock.expectOne((req) => req.url === 'https://dummyjson.com/products');
  expect(request.request.params.get('limit')).toBe('0');
  expect(request.request.params.get('select')).toContain('thumbnail');
  request.flush({ products, total: products.length, skip: 0, limit: 0 });
}

describe('ProductService', () => {
  let service: ProductService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProductService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('loads the catalogue once and keeps only store categories', () => {
    let result: ProductListResponse | undefined;
    service.search({}).subscribe((value) => (result = value));

    flushCatalog(httpMock);

    expect(result?.total).toBe(3);
    expect(result?.products.some((product) => product.category === 'beauty')).toBe(false);
    expect(service.source()).toBe('api');
  });

  it('reuses the loaded catalogue for the next queries', () => {
    service.search({}).subscribe();
    flushCatalog(httpMock);

    service.search({ search: 'laptop' }).subscribe();
    service.search({ category: 'tablets' }).subscribe();
    httpMock.expectNone((req) => req.url === 'https://dummyjson.com/products');
  });

  it('filters by search text (case-insensitive, all words) and category', () => {
    let byText: ProductListResponse | undefined;
    let byWords: ProductListResponse | undefined;
    let byCategory: ProductListResponse | undefined;
    service.search({ search: 'alpha' }).subscribe((value) => (byText = value));
    flushCatalog(httpMock);

    expect(byText?.products.map((product) => product.title)).toEqual(['Alpha Phone']);

    service.search({ search: 'beta laptop' }).subscribe((value) => (byWords = value));
    expect(byWords?.products.map((product) => product.title)).toEqual(['Beta Laptop']);

    service.search({ category: 'laptops' }).subscribe((value) => (byCategory = value));
    expect(byCategory?.products.map((product) => product.title)).toEqual(['Beta Laptop']);
  });

  it('sorts products by price and rating', () => {
    let cheap: ProductListResponse | undefined;
    let topRated: ProductListResponse | undefined;
    service.search({ sortBy: 'price-asc' }).subscribe((value) => (cheap = value));
    flushCatalog(httpMock);

    expect(cheap?.products.map((product) => product.price)).toEqual([300, 500, 900]);

    service.search({ sortBy: 'rating' }).subscribe((value) => (topRated = value));
    expect(topRated?.products.map((product) => product.rating)).toEqual([4.9, 4.6, 4.2]);
  });

  it('paginates results', () => {
    const many = Array.from({ length: PAGE_SIZE + 3 }, (_, index) =>
      apiProduct(index + 1, { title: `Phone ${index + 1}` }),
    );
    let pageTwo: ProductListResponse | undefined;
    service.search({ page: 2 }).subscribe((value) => (pageTwo = value));
    flushCatalog(httpMock, many);

    expect(pageTwo?.total).toBe(PAGE_SIZE + 3);
    expect(pageTwo?.products.length).toBe(3);
    expect(pageTwo?.skip).toBe(PAGE_SIZE);
  });

  it('finds a product by id', () => {
    let product: Product | undefined;
    service.getById(2).subscribe((value) => (product = value));
    flushCatalog(httpMock);

    expect(product?.title).toBe('Beta Laptop');
  });

  it('reports a readable error for an unknown product id', () => {
    let message = '';
    service.getById(999).subscribe({ error: (error: Error) => (message = error.message) });
    flushCatalog(httpMock);

    expect(message).toContain('Товар не найден');
  });

  it('falls back to built-in demo products when the API is unreachable', () => {
    let result: ProductListResponse | undefined;
    service.search({ search: 'aurora', sortBy: 'price-desc' }).subscribe((value) => (result = value));

    const request = httpMock.expectOne((req) => req.url === 'https://dummyjson.com/products');
    request.error(new ProgressEvent('error'));

    const titles = result?.products.map((product) => product.title) ?? [];
    expect(service.source()).toBe('fallback');
    expect(titles.length).toBeGreaterThan(0);
    expect(titles.every((title) => title.toLowerCase().includes('aurora'))).toBe(true);
    const prices = result?.products.map((product) => product.price) ?? [];
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
  });

  it('serves fallback products by id after an API failure', () => {
    let product: Product | undefined;
    service.getById(9001).subscribe((value) => (product = value));

    const request = httpMock.expectOne((req) => req.url === 'https://dummyjson.com/products');
    request.error(new ProgressEvent('error'));

    expect(product?.title).toContain('Aurora');
    expect(service.source()).toBe('fallback');
  });
});
