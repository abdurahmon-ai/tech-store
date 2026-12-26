import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { ImageFallback } from '../../directives/image-fallback';

@Component({
  selector: 'app-cart-drawer',
  imports: [RouterLink, CurrencyPipe, ImageFallback],
  templateUrl: './cart-drawer.html',
  styleUrl: './cart-drawer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onClose()',
  },
})
export class CartDrawer {
  protected readonly cart = inject(CartService);

  onClose(): void {
    this.cart.closeDrawer();
  }
}
