import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { formatCurrency } from '@app/lib/format';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { CoverageItem } from '@app/data/types';

@Component({
  selector: 'app-coverage-list',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="space-y-3" *transloco="let t">
      @for (c of normalized; track c.key) {
        <li class="flex items-start gap-3">
          <span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-500">
            <app-icon name="check" [size]="13" [strokeWidth]="2.5" />
          </span>
          <div class="flex flex-1 items-baseline justify-between gap-3">
            <span class="text-sm text-body">{{ t('products.coverages.' + c.key) }}</span>
            @if (c.limit != null) {
              <span class="shrink-0 text-sm font-medium text-heading tabular-nums">
                {{ t('products.upTo') }} {{ formatCurrency(c.limit, lang()) }}
              </span>
            } @else {
              <span class="shrink-0 text-xs font-medium text-success-600 dark:text-success-500">
                {{ t('products.included') }}
              </span>
            }
          </div>
        </li>
      }
    </ul>
  `,
})
export class CoverageListComponent {
  /** product coverages with limits, or a plain list of coverage keys */
  @Input({ required: true }) set items(v: CoverageItem[] | string[]) {
    this.normalized =
      v.length > 0 && typeof v[0] === 'object'
        ? (v as CoverageItem[])
        : (v as string[]).map((key) => ({ key, limit: null }));
  }
  protected normalized: CoverageItem[] = [];

  private transloco = inject(TranslocoService);
  protected formatCurrency = formatCurrency;
  protected lang = () => this.transloco.getActiveLang();
}
