import { TestBed } from '@angular/core/testing';
import { CartService } from './cart.service';
import { Product } from '../models/product.model';
import { CheckoutCustomer } from '../models/cart.model';

const phone: Product = {
  id: 1,
  title: 'Тестовый смартфон',
  description: 'Описание',
  category: 'smartphones',
  price: 200,
  discountPercentage: 10,
  rating: 4.5,
  stock: 5,
  brand: 'Test',
  thumbnail: 'phone.jpg',
  images: ['phone.jpg'],
};

const laptop: Product = {
  id: 2,
  title: 'Тестовый ноутбук',
  description: 'Описание',
  category: 'laptops',
  price: 1000,
  discountPercentage: 0,
  rating: 4.8,
  stock: 2,
  brand: 'Test',
  thumbnail: 'laptop.jpg',
  images: ['laptop.jpg'],
};

const customer: CheckoutCustomer = {
  name: 'Иван Иванов',
  email: 'ivan@example.com',
  phone: '+7 999 123-45-67',
  address: 'Москва, ул. Тверская, 1',
  comment: '',
  delivery: 'pickup',
  payment: 'card',
};

describe('CartService', () => {
  let service: CartService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(CartService);
  });

  it('adds a product and counts it', () => {
    service.add(phone);
    expect(service.items().length).toBe(1);
    expect(service.totals().count).toBe(1);
    expect(service.totals().subtotal).toBe(180);
  });

  it('increments quantity for an existing product instead of adding a second line', () => {
    service.add(phone);
    service.add(phone, 2);
    expect(service.items().length).toBe(1);
    expect(service.quantityOf(phone.id)).toBe(3);
  });

  it('does not exceed stock', () => {
    service.add(phone, 10);
    expect(service.quantityOf(phone.id)).toBe(5);
    service.increment(phone.id);
    expect(service.quantityOf(phone.id)).toBe(5);
  });

  it('decrements and removes a line when quantity reaches zero', () => {
    service.add(phone);
    service.decrement(phone.id);
    expect(service.items().length).toBe(0);
  });

  it('calculates delivery cost depending on subtotal', () => {
    service.add(phone);
    expect(service.deliveryCost('courier')).toBe(15);
    expect(service.deliveryCost('pickup')).toBe(0);

    service.add(laptop);
    expect(service.deliveryCost('courier')).toBe(0);
  });

  it('places an order and clears the cart', () => {
    service.add(phone);
    const order = service.placeOrder(customer);

    expect(order.lines.length).toBe(1);
    expect(order.totals.grandTotal).toBe(180);
    expect(order.customer.name).toBe('Иван Иванов');
    expect(service.items().length).toBe(0);
    expect(service.isEmpty()).toBe(true);
  });
});
