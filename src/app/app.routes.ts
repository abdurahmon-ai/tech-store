import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'catalog',
  },
  {
    path: 'catalog',
    title: 'Каталог — ТехноМаркет',
    loadComponent: () => import('./pages/catalog/catalog').then((m) => m.CatalogPage),
  },
  {
    path: 'product/:id',
    title: 'Товар — ТехноМаркет',
    loadComponent: () => import('./pages/product/product').then((m) => m.ProductPage),
  },
  {
    path: 'cart',
    title: 'Корзина — ТехноМаркет',
    loadComponent: () => import('./pages/cart/cart').then((m) => m.CartPage),
  },
  {
    path: 'checkout',
    title: 'Оформление заказа — ТехноМаркет',
    loadComponent: () => import('./pages/checkout/checkout').then((m) => m.CheckoutPage),
  },
  {
    path: 'order-success',
    title: 'Заказ оформлен — ТехноМаркет',
    loadComponent: () =>
      import('./pages/order-success/order-success').then((m) => m.OrderSuccessPage),
  },
  { path: '**', redirectTo: 'catalog' },
];
