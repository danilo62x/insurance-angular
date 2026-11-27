import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { PRODUCTS, getProduct } from '@app/data/products';
import { formatCurrency } from '@app/lib/format';
import { CoverageListComponent } from '@app/components/ins/coverage-list.component';
import { BreadcrumbComponent, type Crumb } from '@app/components/ui/breadcrumb.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { ProductType } from '@app/data/types';

@Component({
  selector: 'app-product-detail-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, CoverageListComponent, BreadcrumbComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8" *transloco="let t">
      <app-breadcrumb [items]="crumbs(t)" />

      <!-- Header -->
      <div class="mt-6 flex flex-col gap-6 rounded-3xl border border-themed surface-card p-8 shadow-theme-sm sm:flex-row sm:items-center">
        <span class="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-white shadow-theme-md" [style.background-color]="product().color">
          <app-icon [name]="product().icon" [size]="30" />
        </span>
        <div class="flex-1">
          <h1 class="text-3xl font-bold text-heading">{{ t('products.names.' + product().type) }}</h1>
          <p class="mt-2 text-muted">{{ t('products.long.' + product().type) }}</p>
        </div>
        <div class="shrink-0 text-center sm:text-right">
          <p class="text-xs text-muted">{{ t('products.fromLabel') }}</p>
          <p class="text-2xl font-bold text-brand-600 dark:text-brand-400">
            {{ formatCurrency(product().premiumFrom, lang()) }}
            <span class="text-sm font-medium text-muted">{{ t('common.perMonth') }}</span>
          </p>
          <a routerLink="/cotacao" class="mt-3 flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 text-sm font-semibold text-white transition hover:bg-brand-600">
            <app-icon name="clipboard-check" [size]="16" /> {{ t('products.quoteCta') }}
          </a>
        </div>
      </div>

      <div class="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <!-- Coverages -->
        <div class="surface-card rounded-2xl border p-6 shadow-theme-sm">
          <h2 class="text-lg font-semibold text-heading">{{ t('products.coveragesTitle') }}</h2>
          <p class="mt-1 text-sm text-muted">{{ t('products.coveragesSubtitle') }}</p>
          <div class="mt-5">
            <app-coverage-list [items]="product().coverages" />
          </div>
        </div>

        <!-- Benefits -->
        <div class="surface-card rounded-2xl border p-6 shadow-theme-sm">
          <h2 class="text-lg font-semibold text-heading">{{ t('products.benefitsTitle') }}</h2>
          <ul class="mt-5 space-y-4">
            @for (i of benefitsRange(); track i) {
              <li class="flex items-start gap-3">
                <span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                  <app-icon name="check-circle" [size]="16" />
                </span>
                <div>
                  <p class="text-sm font-medium text-heading">{{ t('products.benefits.' + product().type + '.' + i + '.title') }}</p>
                  <p class="text-xs text-muted">{{ t('products.benefits.' + product().type + '.' + i + '.desc') }}</p>
                </div>
              </li>
            }
          </ul>
        </div>
      </div>

      <!-- FAQ -->
      <div class="mt-8">
        <h2 class="text-xl font-bold text-heading">{{ t('products.faqTitle') }}</h2>
        <div class="mt-5 space-y-3">
          @for (i of faqRange(); track i) {
            <div class="surface-card overflow-hidden rounded-xl border">
              <button
                type="button"
                (click)="openFaq.set(openFaq() === i ? null : i)"
                class="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
              >
                <span class="text-sm font-medium text-heading">{{ t('products.faq.' + product().type + '.' + i + '.q') }}</span>
                <app-icon name="chevron-down" [size]="18" [class]="'shrink-0 text-muted transition ' + (openFaq() === i ? 'rotate-180' : '')" />
              </button>
              @if (openFaq() === i) {
                <p class="border-t border-themed px-5 py-4 text-sm text-muted">{{ t('products.faq.' + product().type + '.' + i + '.a') }}</p>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class ProductDetailPageComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private transloco = inject(TranslocoService);

  protected formatCurrency = formatCurrency;
  protected lang = () => this.transloco.getActiveLang();
  readonly openFaq = signal<number | null>(0);

  private slug = signal<string>('auto');
  readonly product = computed(() => getProduct(this.slug() as ProductType));

  constructor() {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    const valid = PRODUCTS.some((p) => p.slug === slug);
    if (!valid) {
      this.router.navigate(['/produtos'], { replaceUrl: true });
      usePageTitle('products.pageTitle');
      return;
    }
    this.slug.set(slug);
    usePageTitle(`products.names.${slug}`);
  }

  benefitsRange() {
    return Array.from({ length: this.product().benefits }, (_, i) => i);
  }
  faqRange() {
    return Array.from({ length: this.product().faqCount }, (_, i) => i);
  }
  crumbs(t: (k: string) => string): Crumb[] {
    return [
      { label: t('nav.home'), href: '/', icon: 'home' },
      { label: t('nav.products'), href: '/produtos' },
      { label: t('products.names.' + this.product().type) },
    ];
  }
}
