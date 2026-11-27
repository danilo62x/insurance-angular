import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { PRODUCTS, getProduct } from '@app/data/products';
import { InsuranceService } from '@app/core/services/insurance.service';
import { UiService } from '@app/core/services/ui.service';
import { formatCurrency } from '@app/lib/format';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { ProductType } from '@app/data/types';

const TIERS: Array<'basico' | 'intermediario' | 'completo'> = ['basico', 'intermediario', 'completo'];

@Component({
  selector: 'app-quote-page',
  standalone: true,
  imports: [FormsModule, RouterLink, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8" *transloco="let t">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-4xl font-bold text-heading">{{ t('quote.title') }}</h1>
        <p class="mt-3 text-muted">{{ t('quote.subtitle') }}</p>
      </div>

      <div class="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <!-- Form -->
        <div class="surface-card rounded-2xl border p-6 shadow-theme-sm">
          <!-- Product picker -->
          <label class="block text-sm font-medium text-heading">{{ t('quote.productLabel') }}</label>
          <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
            @for (p of products; track p.type) {
              <button
                type="button"
                (click)="selectProduct(p.type)"
                [class]="
                  'flex flex-col items-center gap-2 rounded-xl border p-3 text-xs font-medium transition ' +
                  (draft().product === p.type
                    ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400'
                    : 'border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800')
                "
              >
                <span class="flex h-8 w-8 items-center justify-center rounded-lg text-white" [style.background-color]="p.color">
                  <app-icon [name]="p.icon" [size]="16" />
                </span>
                {{ t('products.names.' + p.type) }}
              </button>
            }
          </div>

          <!-- Fields -->
          <div class="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <label class="block text-sm font-medium text-heading">{{ t('quote.ageLabel') }}</label>
              <input
                type="number"
                min="18"
                max="90"
                [ngModel]="draft().age"
                (ngModelChange)="ins.updateDraft({ age: +$event, estimate: null }); submitted.set(false)"
                class="focus-ring mt-2 h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-heading">{{ t('quote.insuredLabel.' + draft().product) }}</label>
              <input
                type="number"
                min="0"
                step="1000"
                [ngModel]="draft().insuredAmount"
                (ngModelChange)="ins.updateDraft({ insuredAmount: +$event, estimate: null }); submitted.set(false)"
                class="focus-ring mt-2 h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              />
            </div>
          </div>

          <!-- Tier -->
          <div class="mt-6">
            <label class="block text-sm font-medium text-heading">{{ t('quote.tierLabel') }}</label>
            <div class="mt-3 grid grid-cols-3 gap-2">
              @for (tier of tiers; track tier) {
                <button
                  type="button"
                  (click)="ins.updateDraft({ tier, estimate: null }); submitted.set(false)"
                  [class]="
                    'rounded-xl border p-3 text-sm font-medium transition ' +
                    (draft().tier === tier
                      ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400'
                      : 'border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800')
                  "
                >
                  {{ t('quote.tiers.' + tier) }}
                </button>
              }
            </div>
          </div>

          <!-- Contact -->
          <div class="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <label class="block text-sm font-medium text-heading">{{ t('quote.nameLabel') }}</label>
              <input
                type="text"
                [ngModel]="draft().name"
                (ngModelChange)="ins.updateDraft({ name: $event })"
                [placeholder]="t('quote.namePlaceholder')"
                class="focus-ring mt-2 h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-heading">{{ t('quote.emailLabel') }}</label>
              <input
                type="email"
                [ngModel]="draft().email"
                (ngModelChange)="ins.updateDraft({ email: $event })"
                placeholder="seu@email.com"
                class="focus-ring mt-2 h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              />
            </div>
          </div>

          <button
            type="button"
            (click)="handleCompute()"
            class="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-500 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            <app-icon name="percent" [size]="18" /> {{ t('quote.computeCta') }}
          </button>
        </div>

        <!-- Result -->
        <div class="lg:sticky lg:top-24 lg:self-start">
          <div class="surface-card rounded-2xl border p-6 shadow-theme-sm">
            <div class="flex items-center gap-3">
              <span class="flex h-11 w-11 items-center justify-center rounded-xl text-white" [style.background-color]="product().color">
                <app-icon [name]="product().icon" [size]="22" />
              </span>
              <div>
                <p class="text-sm font-semibold text-heading">{{ t('products.names.' + draft().product) }}</p>
                <p class="text-xs text-muted">{{ t('quote.tiers.' + draft().tier) }}</p>
              </div>
            </div>

            @if (submitted() && draft().estimate != null) {
              <div class="mt-6 rounded-2xl bg-brand-50 p-5 text-center dark:bg-brand-500/10">
                <p class="text-xs font-medium text-muted">{{ t('quote.estimateLabel') }}</p>
                <p class="mt-1 text-3xl font-bold text-brand-600 dark:text-brand-400">
                  {{ formatCurrency(draft().estimate! / 12, lang()) }}
                  <span class="text-sm font-medium text-muted">{{ t('common.perMonth') }}</span>
                </p>
                <p class="mt-1 text-xs text-muted">
                  {{ t('quote.orYear', { value: formatCurrency(draft().estimate!, lang()) }) }}
                </p>
              </div>
              <p class="mt-4 text-xs text-muted">{{ t('quote.disclaimer') }}</p>
              <button
                type="button"
                (click)="handleSaveLead()"
                class="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-500 text-sm font-semibold text-white transition hover:bg-brand-600"
              >
                <app-icon name="send" [size]="16" /> {{ t('quote.saveCta') }}
              </button>
              <a routerLink="/contato" class="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-themed text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">
                <app-icon name="phone-call" [size]="16" /> {{ t('quote.talkCta') }}
              </a>
            } @else {
              <div class="mt-6 flex flex-col items-center py-8 text-center">
                <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-muted dark:bg-gray-800">
                  <app-icon name="percent" [size]="26" />
                </span>
                <p class="mt-4 text-sm text-muted">{{ t('quote.emptyResult') }}</p>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class QuotePageComponent {
  protected ins = inject(InsuranceService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  protected readonly products = PRODUCTS;
  protected readonly tiers = TIERS;
  protected formatCurrency = formatCurrency;
  protected lang = () => this.transloco.getActiveLang();
  protected draft = this.ins.draft;
  readonly submitted = signal(false);

  readonly product = computed(() => getProduct(this.draft().product));

  constructor() {
    usePageTitle('nav.quote');
  }

  selectProduct(type: ProductType) {
    this.ins.updateDraft({ product: type, estimate: null });
    this.submitted.set(false);
  }

  handleCompute() {
    this.ins.computeDraft();
    this.submitted.set(true);
  }

  handleSaveLead() {
    const d = this.draft();
    if (d.estimate == null) return;
    this.ins.createQuote({
      product: d.product,
      clientId: null,
      leadName: d.name || this.transloco.translate('quote.anonymousLead'),
      leadEmail: d.email,
      estimatedPremium: d.estimate,
      insuredAmount: d.insuredAmount,
      summary: `${this.transloco.translate('products.names.' + d.product)} · ${this.transloco.translate('quote.tiers.' + d.tier)}`,
    });
    this.ui.notifySuccess(this.transloco.translate('quote.savedToast'));
  }
}
