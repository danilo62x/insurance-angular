import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { formatCurrency, formatDate } from '@app/lib/format';
import { getProduct } from '@app/data/products';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { Quote } from '@app/data/types';

@Component({
  selector: 'app-quote-card',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      *transloco="let t"
      draggable="true"
      (dragstart)="dragStart.emit($event)"
      (dragend)="dragEnd.emit()"
      (click)="cardClick.emit()"
      [class]="
        'surface-card cursor-grab rounded-xl border p-3 shadow-theme-xs transition active:cursor-grabbing hover:shadow-theme-md ' +
        (dragging ? 'opacity-40' : '')
      "
    >
      <div class="flex items-start justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="flex h-7 w-7 items-center justify-center rounded-lg text-white" [style.background-color]="product().color">
            <app-icon [name]="product().icon" [size]="15" />
          </span>
          <p class="text-sm font-semibold text-heading">{{ quote.leadName }}</p>
        </div>
        <span class="text-[11px] font-medium text-muted">{{ quote.ref }}</span>
      </div>

      <p class="mt-2 text-xs text-muted">{{ quote.summary }}</p>

      <p class="mt-3 text-base font-bold text-brand-600 dark:text-brand-400">
        {{ formatCurrency(quote.estimatedPremium, lang()) }}
        <span class="text-[11px] font-medium text-muted">{{ t('common.perYear') }}</span>
      </p>

      <div class="mt-3 flex items-center justify-between border-t border-themed pt-2.5 text-xs text-muted">
        <span>{{ t('products.names.' + quote.product) }}</span>
        <span class="flex items-center gap-1">
          <app-icon name="clock" [size]="13" />
          {{ formatDate(quote.createdAt, lang()) }}
        </span>
      </div>
    </div>
  `,
})
export class QuoteCardComponent {
  @Input({ required: true }) set quote(v: Quote) {
    this._quote.set(v);
  }
  get quote() {
    return this._quote();
  }
  private _quote = signal<Quote>({} as Quote);
  @Input() dragging = false;

  @Output() dragStart = new EventEmitter<DragEvent>();
  @Output() dragEnd = new EventEmitter<void>();
  @Output() cardClick = new EventEmitter<void>();

  private transloco = inject(TranslocoService);
  protected formatCurrency = formatCurrency;
  protected formatDate = formatDate;
  protected lang = () => this.transloco.getActiveLang();
  readonly product = computed(() => getProduct(this._quote().product));
}
