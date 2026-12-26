import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap, tap } from 'rxjs';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { Product, categoryName, finalPrice } from '../../models/product.model';
import { ImageFallback } from '../../directives/image-fallback';

@Component({
  selector: 'app-product-page',
  imports: [RouterLink, CurrencyPipe, ImageFallback],
  templateUrl: './product.html',
  styleUrl: './product.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductPage {
  private readonly route = inject(ActivatedRoute);
  private readonly productService = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly cart = inject(CartService);

  protected readonly categoryName = categoryName;
  protected readonly finalPrice = finalPrice;

  protected readonly product = signal<Product | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly activeImage = signal('');
  protected readonly quantity = signal(1);

  protected readonly inCart = () => {
    const current = this.product();
    return current ? this.cart.quantityOf(current.id) : 0;
  };

  constructor() {
    this.route.paramMap
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
          this.quantity.set(1);
        }),
        switchMap((params) => {
          const id = Number(params.get('id'));
          if (!Number.isFinite(id) || id <= 0) {
            return of(null);
          }
          return this.productService.getById(id).pipe(
            catchError((error: Error) => {
              this.error.set(error.message);
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((product) => {
        this.loading.set(false);
        this.product.set(product);
        this.activeImage.set(product?.images[0] ?? product?.thumbnail ?? '');
        if (!product && !this.error()) {
          this.error.set('Товар не найден. Возможно, ссылка устарела.');
        }
      });
  }

  protected setQuantity(value: number): void {
    const max = this.product()?.stock ?? 1;
    this.quantity.set(Math.min(Math.max(value, 1), Math.max(max, 1)));
  }

  protected onQuantityInput(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.setQuantity(Number.isFinite(value) ? value : 1);
  }

  protected addToCart(): void {
    const product = this.product();
    if (!product || product.stock <= 0) {
      return;
    }
    this.cart.add(product, this.quantity());
  }
}
