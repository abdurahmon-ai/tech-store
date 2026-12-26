import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { CartService } from '../../services/cart.service';
import {
  CheckoutCustomer,
  DELIVERY_LABELS,
  DELIVERY_PRICES,
  DeliveryOption,
  FREE_DELIVERY_FROM,
  PAYMENT_LABELS,
  PaymentOption,
} from '../../models/cart.model';

function phoneValidator(control: AbstractControl): ValidationErrors | null {
  const digits = String(control.value ?? '').replace(/\D/g, '');
  return digits.length >= 10 ? null : { phone: true };
}

@Component({
  selector: 'app-checkout-page',
  imports: [ReactiveFormsModule, CurrencyPipe, RouterLink],
  templateUrl: './checkout.html',
  styleUrl: './checkout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  protected readonly cart = inject(CartService);

  protected readonly deliveryLabels = DELIVERY_LABELS;
  protected readonly paymentLabels = PAYMENT_LABELS;
  protected readonly deliveryOptions: readonly DeliveryOption[] = ['courier', 'pickup'];
  protected readonly paymentOptions: readonly PaymentOption[] = ['card', 'cash'];
  protected readonly freeFrom = FREE_DELIVERY_FROM;
  protected readonly submitted = signal(false);

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, phoneValidator]],
    address: ['', [Validators.required, Validators.minLength(5)]],
    delivery: this.fb.control<DeliveryOption>('courier'),
    payment: this.fb.control<PaymentOption>('card'),
    comment: ['', [Validators.maxLength(300)]],
  });

  protected readonly deliveryCost = computed(() =>
    this.cart.deliveryCost(this.form.controls.delivery.getRawValue()),
  );

  protected readonly grandTotal = computed(() => this.cart.totals().total + this.deliveryCost());

  protected showError(name: 'name' | 'email' | 'phone' | 'address' | 'comment'): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.dirty || control.touched || this.submitted());
  }

  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.cart.isEmpty()) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const customer: CheckoutCustomer = {
      name: value.name.trim(),
      email: value.email.trim(),
      phone: value.phone.trim(),
      address: value.address.trim(),
      comment: value.comment.trim(),
      delivery: value.delivery,
      payment: value.payment,
    };
    this.cart.placeOrder(customer);
    void this.router.navigate(['/order-success']);
  }
}
