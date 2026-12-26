import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyPipe } from '@angular/common';
import { ActivatedRoute, ParamMap, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { catchError, of, switchMap, tap } from 'rxjs';
import { ProductService } from '../../services/product.service';
import {
  CATEGORIES,
  PAGE_SIZE,
  Product,
  SORT_LABELS,
  SORT_OPTIONS,
  SortOption,
} from '../../models/product.model';
import { ProductCard } from '../../components/product-card/product-card';

@Component({
  selector: 'app-catalog-page',
  imports: [ProductCard, RouterLink, FormsModule, CurrencyPipe],
  templateUrl: './catalog.html',
  styleUrl: './catalog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogPage {
  private readonly productService = inject(ProductService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly sortLabels = SORT_LABELS;
  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly source = this.productService.source;

  protected readonly promo = signal<Product | null>(null);
  protected readonly categories = CATEGORIES;
  protected readonly products = signal<Product[]>([]);
  protected readonly total = signal(0);
  protected readonly page = signal(1);
  protected readonly category = signal<string | null>(null);
  protected readonly sortBy = signal<SortOption>('default');
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly totalPages = signal(1);
  protected readonly searchDraft = signal('');
  protected readonly lastAdded = signal<string | null>(null);

  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.route.queryParamMap
      .pipe(
        tap((params) => this.applyParams(params)),
        switchMap((params) => {
          this.loading.set(true);
          this.error.set(null);
          const sort = params.get('sort') as SortOption | null;
          return this.productService
            .search({
              search: params.get('q') ?? undefined,
              category: params.get('category') ?? undefined,
              sortBy: sort && SORT_OPTIONS.includes(sort) ? sort : 'default',
              page: Number(params.get('page') ?? '1') || 1,
            })
            .pipe(
              catchError((error: Error) => {
                this.error.set(error.message);
                return of(null);
              }),
            );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((response) => {
        this.loading.set(false);
        if (!response) {
          this.products.set([]);
          this.total.set(0);
          this.totalPages.set(1);
          return;
        }
        this.products.set(response.products);
        this.total.set(response.total);
        this.totalPages.set(Math.max(1, Math.ceil(response.total / PAGE_SIZE)));
        if (!this.promo() && response.products.length > 0 && !this.category()) {
          const best = [...response.products].sort(
            (a, b) => b.discountPercentage - a.discountPercentage,
          )[0];
          this.promo.set(best);
        }
      });

    this.destroyRef.onDestroy(() => {
      if (this.toastTimer) {
        clearTimeout(this.toastTimer);
      }
    });
  }

  protected onSearch(): void {
    this.updateQuery({ q: this.searchDraft().trim() || null, page: null });
  }

  protected onSort(value: string): void {
    this.updateQuery({ sort: value === 'default' ? null : value, page: null });
  }

  protected onCategory(slug: string | null): void {
    this.updateQuery({ category: slug, page: null, q: null });
  }

  protected goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) {
      return;
    }
    this.updateQuery({ page: page === 1 ? null : String(page) });
  }

  protected resetAll(): void {
    this.searchDraft.set('');
    void this.router.navigate(['/catalog']);
  }

  protected onAdded(product: Product): void {
    this.lastAdded.set(product.title);
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => this.lastAdded.set(null), 2500);
  }

  protected pages(): number[] {
    return Array.from({ length: this.totalPages() }, (_, index) => index + 1);
  }

  private applyParams(params: ParamMap): void {
    const q = params.get('q') ?? '';
    this.searchDraft.set(q);
    this.category.set(params.get('category'));
    const sort = params.get('sort') as SortOption | null;
    this.sortBy.set(sort && SORT_OPTIONS.includes(sort) ? sort : 'default');
    this.page.set(Number(params.get('page') ?? '1') || 1);
  }

  private updateQuery(patch: Record<string, string | null>): void {
    void this.router.navigate(['/catalog'], {
      queryParams: patch,
      queryParamsHandling: 'merge',
    });
  }
}
