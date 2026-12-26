import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CurrencyPipe, DatePipe, registerLocaleData } from '@angular/common';
import localeRu from '@angular/common/locales/ru';
import { RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { DELIVERY_LABELS, PAYMENT_LABELS } from '../../models/cart.model';
import { formatPrice } from '../../models/product.model';

registerLocaleData(localeRu);

@Component({
  selector: 'app-order-success-page',
  imports: [RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './order-success.html',
  styleUrl: './order-success.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderSuccessPage {
  protected readonly cart = inject(CartService);
  protected readonly deliveryLabels = DELIVERY_LABELS;
  protected readonly paymentLabels = PAYMENT_LABELS;
  protected readonly formatPrice = formatPrice;
}
