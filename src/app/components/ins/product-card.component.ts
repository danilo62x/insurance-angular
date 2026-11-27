import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { formatCurrency } from '@app/lib/format';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { Product } from '@app/data/types';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a
      *transloco="let t"
      [routerLink]="'/produtos/' + product.slug"
      class="group surface-card flex flex-col rounded-2xl border p-6 shadow-theme-sm transition hover:-translate-y-1 hover:shadow-theme-lg"
    >
      <span
        class="flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-theme-sm"
        [style.background-color]="product.color"
      >
        <app-icon [name]="product.icon" [size]="24" />
      </span>
      <h3 class="mt-5 text-lg font-semibold text-heading">{{ t('products.names.' + product.type) }}</h3>
      <p class="mt-1.5 flex-1 text-sm text-muted">{{ t('products.short.' + product.type) }}</p>

      <div class="mt-5 flex items-end justify-between border-t border-themed pt-4">
        <div>
          <p class="text-xs text-muted">{{ t('products.fromLabel') }}</p>
          <p class="text-lg font-bold text-heading">
            {{ formatCurrency(product.premiumFrom, lang()) }}
            <span class="text-xs font-medium text-muted">{{ t('common.perMonth') }}</span>
          </p>
        </div>
        <span class="flex items-center gap-1 text-sm font-medium text-brand-600 transition group-hover:gap-2 dark:text-brand-400">
          {{ cta ? t('products.viewDetails') : t('common.seeMore') }}
          <app-icon name="arrow-right" [size]="16" />
        </span>
      </div>
    </a>
  `,
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Product;
  /** compact variant for grids vs. detailed CTA card */
  @Input() cta = false;

  private transloco = inject(TranslocoService);
  protected formatCurrency = formatCurrency;
  protected lang = () => this.transloco.getActiveLang();
}
