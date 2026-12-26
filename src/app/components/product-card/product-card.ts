import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Product, categoryName, finalPrice } from '../../models/product.model';
import { CartService } from '../../services/cart.service';
import { ImageFallback } from '../../directives/image-fallback';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, CurrencyPipe, ImageFallback],
  templateUrl: './product-card.html',
  styleUrl: './product-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCard {
  private readonly cart = inject(CartService);

  readonly product = input.required<Product>();
  readonly added = output<Product>();

  protected readonly categoryName = categoryName;
  protected readonly finalPrice = finalPrice;

  protected readonly inCart = () => this.cart.quantityOf(this.product().id);

  protected onAdd(): void {
    this.cart.add(this.product());
    this.added.emit(this.product());
  }
}
