import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule } from '@jsverse/transloco';
import { PRODUCT_TYPES } from '@app/data/products';
import { IconComponent } from '@app/components/ui/icon-base.component';

const selectClass = 'h-10 rounded-lg border border-themed bg-transparent px-3 text-sm text-body focus-ring';

export interface FilterPatch {
  query?: string;
  product?: string;
  status?: string;
}

@Component({
  selector: 'app-filter-bar',
  standalone: true,
  imports: [FormsModule, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="surface-card rounded-2xl border p-4" *transloco="let t">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div class="relative flex-1">
          <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <app-icon name="search" [size]="16" />
          </span>
          <input
            [ngModel]="query"
            (ngModelChange)="changed.emit({ query: $event })"
            [placeholder]="t('filters.searchPlaceholder')"
            class="focus-ring h-10 w-full rounded-lg border border-themed bg-transparent pl-9 pr-3 text-sm text-body"
          />
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <select [class]="selectClass" [ngModel]="product" (ngModelChange)="changed.emit({ product: $event })">
            <option value="">{{ t('filters.allProducts') }}</option>
            @for (p of productTypes; track p) {
              <option [value]="p">{{ t('products.names.' + p) }}</option>
            }
          </select>

          <select [class]="selectClass" [ngModel]="status" (ngModelChange)="changed.emit({ status: $event })">
            <option value="">{{ t('filters.allStatuses') }}</option>
            @for (s of statuses; track s) {
              <option [value]="s">{{ t(statusNs + '.statuses.' + s) }}</option>
            }
          </select>

          @if (hasFilters) {
            <button
              type="button"
              (click)="reset.emit()"
              class="flex h-10 items-center gap-1.5 rounded-lg border border-themed px-3 text-sm text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <app-icon name="x" [size]="15" /> {{ t('filters.clear') }}
            </button>
          }
        </div>
      </div>
    </div>
  `,
})
export class FilterBarComponent {
  @Input() query = '';
  @Input() product = '';
  @Input() status = '';
  /** status option values (policy or claim statuses) */
  @Input() statuses: string[] = [];
  /** i18n namespace for status labels, e.g. 'policies' or 'claims' */
  @Input() statusNs: 'policies' | 'claims' = 'policies';

  @Output() changed = new EventEmitter<FilterPatch>();
  @Output() reset = new EventEmitter<void>();

  protected readonly productTypes = PRODUCT_TYPES;
  protected readonly selectClass = selectClass;

  get hasFilters() {
    return this.query !== '' || this.product !== '' || this.status !== '';
  }
}
