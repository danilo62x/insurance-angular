import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { PRODUCTS } from '@app/data/products';
import { IconComponent } from '@app/components/ui/icon-base.component';

@Component({
  selector: 'app-public-footer',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="border-t border-themed surface-card" *transloco="let t">
      <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div class="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div class="max-w-sm">
            <a routerLink="/" class="flex items-center gap-2.5">
              <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white">
                <app-icon name="umbrella" [size]="18" />
              </span>
              <span class="text-lg font-bold text-heading">{{ t('brand') }}</span>
            </a>
            <p class="mt-4 text-sm text-muted">{{ t('footer.tagline') }}</p>
            <p class="mt-4 text-xs text-muted">{{ t('footer.legal') }}</p>
          </div>

          <div>
            <h4 class="text-sm font-semibold text-heading">{{ t('footer.productsTitle') }}</h4>
            <ul class="mt-4 space-y-2 text-sm">
              @for (p of products; track p.type) {
                <li>
                  <a [routerLink]="'/produtos/' + p.slug" class="text-muted transition hover:text-brand-600">
                    {{ t('products.names.' + p.type) }}
                  </a>
                </li>
              }
            </ul>
          </div>

          <div>
            <h4 class="text-sm font-semibold text-heading">{{ t('footer.companyTitle') }}</h4>
            <ul class="mt-4 space-y-2 text-sm">
              <li><a routerLink="/sobre" class="text-muted transition hover:text-brand-600">{{ t('nav.about') }}</a></li>
              <li><a routerLink="/contato" class="text-muted transition hover:text-brand-600">{{ t('nav.contact') }}</a></li>
              <li><a routerLink="/cotacao" class="text-muted transition hover:text-brand-600">{{ t('nav.quote') }}</a></li>
              <li><a href="#" class="text-muted transition hover:text-brand-600">{{ t('footer.privacy') }}</a></li>
            </ul>
          </div>
        </div>

        <div class="mt-10 flex flex-col items-center justify-between gap-4 border-t border-themed pt-6 sm:flex-row">
          <p class="text-xs text-muted">© {{ year }} {{ t('brand') }}. {{ t('footer.rights') }}</p>
          <div class="flex items-center gap-3">
            @for (icon of socials; track icon) {
              <a
                href="#"
                [attr.aria-label]="icon"
                class="flex h-9 w-9 items-center justify-center rounded-full border border-themed text-muted transition hover:text-brand-500"
              >
                <app-icon [name]="icon" [size]="16" />
              </a>
            }
          </div>
        </div>
      </div>
    </footer>
  `,
})
export class PublicFooterComponent {
  protected readonly products = PRODUCTS;
  protected readonly socials = ['github', 'slack', 'globe'];
  protected readonly year = new Date().getFullYear();
}
