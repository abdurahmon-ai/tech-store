import { Directive, ElementRef, inject, input } from '@angular/core';
import { placeholderFor } from '../data/fallback-products';

@Directive({
  selector: 'img[appImageFallback]',
  host: {
    '(error)': 'onError()',
  },
})
export class ImageFallback {
  private readonly image = inject<ElementRef<HTMLImageElement>>(ElementRef);

  readonly appImageFallback = input.required<{ category?: string; title: string }>();

  onError(): void {
    const element = this.image.nativeElement;
    if (element.dataset['fallbackApplied'] === 'yes') {
      return;
    }
    const info = this.appImageFallback();
    element.dataset['fallbackApplied'] = 'yes';
    element.src = placeholderFor(info.category ?? '', info.title);
  }
}
