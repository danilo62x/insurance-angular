import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { formatCurrency } from '@app/lib/format';

/** Highlighted premium amount with a per-period suffix. */
@Component({
  selector: 'app-premium-badge',
  standalone: true,
  imports: [TranslocoModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="inline-flex items-baseline gap-1" *transloco="let t">
      <span [class]="'font-bold tabular-nums text-brand-600 dark:text-brand-400 ' + text">
        {{ formatCurrency(amount, lang()) }}
      </span>
      <span class="text-xs font-medium text-muted">
        {{ monthly ? t('common.perMonth') : t('common.perYear') }}
      </span>
    </span>
  `,
})
export class PremiumBadgeComponent {
  /** annual premium, BRL */
  @Input({ required: true }) value = 0;
  /** show as monthly (value / 12) */
  @Input() monthly = false;
  @Input() size: 'sm' | 'md' | 'lg' = 'md';

  private transloco = inject(TranslocoService);
  protected formatCurrency = formatCurrency;
  protected lang = () => this.transloco.getActiveLang();

  get amount() {
    return this.monthly ? this.value / 12 : this.value;
  }
  get text() {
    return this.size === 'lg' ? 'text-2xl' : this.size === 'sm' ? 'text-sm' : 'text-base';
  }
}
