import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { PRODUCTS } from '@app/data/products';
import { ProductCardComponent } from '@app/components/ins/product-card.component';
import { IconComponent } from '@app/components/ui/icon-base.component';

@Component({
  selector: 'app-products-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, ProductCardComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8" *transloco="let t">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-4xl font-bold text-heading">{{ t('products.pageTitle') }}</h1>
        <p class="mt-4 text-lg text-muted">{{ t('products.pageSubtitle') }}</p>
      </div>

      <div class="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        @for (p of products; track p.type) {
          <app-product-card [product]="p" [cta]="true" />
        }
      </div>

      <div class="mt-16 flex flex-col items-center gap-6 rounded-3xl bg-brand-500 p-12 text-center text-white">
        <h2 class="text-2xl font-bold">{{ t('products.ctaTitle') }}</h2>
        <p class="max-w-lg text-brand-100">{{ t('products.ctaSubtitle') }}</p>
        <a routerLink="/cotacao" class="flex h-12 items-center gap-2 rounded-xl bg-white px-8 text-sm font-semibold text-brand-600 transition hover:bg-brand-50">
          <app-icon name="clipboard-check" [size]="18" /> {{ t('home.ctaQuote') }}
        </a>
      </div>
    </div>
  `,
})
export class ProductsPageComponent {
  protected readonly products = PRODUCTS;

  constructor() {
    usePageTitle('nav.products');
  }
}
