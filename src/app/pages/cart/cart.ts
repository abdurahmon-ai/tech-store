import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { FREE_DELIVERY_FROM } from '../../models/cart.model';
import { ImageFallback } from '../../directives/image-fallback';

@Component({
  selector: 'app-cart-page',
  imports: [CurrencyPipe, RouterLink, ImageFallback],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPage {
  protected readonly cart = inject(CartService);
  protected readonly freeDeliveryFrom = FREE_DELIVERY_FROM;

  protected readonly lines = computed(() =>
    this.cart.items().map((item) => ({
      ...item,
      lineTotal: item.price * item.quantity,
      image: item.thumbnail,
    })),
  );

  protected removeLine(productId: number): void {
    this.cart.remove(productId);
  }

  protected clearCart(): void {
    if (window.confirm('Очистить корзину?')) {
      this.cart.clear();
    }
  }
}
