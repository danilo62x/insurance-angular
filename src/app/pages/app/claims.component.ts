import { ChangeDetectionStrategy, Component, ViewChild, TemplateRef, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { InsuranceService } from '@app/core/services/insurance.service';
import { UiService } from '@app/core/services/ui.service';
import { filterClaims, EMPTY_CLAIM_FILTERS, clientName, policyNumber, type ClaimFilters } from '@app/data/query';
import { formatCurrency, formatDate } from '@app/lib/format';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { FilterBarComponent, type FilterPatch } from '@app/components/ins/filter-bar.component';
import { ProductIconComponent } from '@app/components/ins/product-icon.component';
import { ClaimStatusPillComponent } from '@app/components/ins/status-pill.component';
import { ClaimTimelineComponent } from '@app/components/ins/claim-timeline.component';
import { DataTableComponent, type DataColumn } from '@app/components/ui/data-table.component';
import { DrawerComponent } from '@app/components/ui/drawer.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { Claim, ClaimStatus } from '@app/data/types';

const CLAIM_STATUSES: ClaimStatus[] = ['aberto', 'analise', 'aprovado', 'negado', 'pago'];

/** Allowed forward transitions for the action buttons. */
const NEXT: Record<ClaimStatus, ClaimStatus[]> = {
  aberto: ['analise'],
  analise: ['aprovado', 'negado'],
  aprovado: ['pago'],
  negado: [],
  pago: [],
};

@Component({
  selector: 'app-claims-page',
  standalone: true,
  imports: [
    TranslocoModule,
    PageHeaderComponent,
    FilterBarComponent,
    ProductIconComponent,
    ClaimStatusPillComponent,
    ClaimTimelineComponent,
    DataTableComponent,
    DrawerComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('claims.title')" [subtitle]="t('claims.subtitle')" />

      <div class="space-y-5">
        <app-filter-bar
          [query]="filters().query"
          [product]="filters().product"
          [status]="filters().status"
          [statuses]="statuses"
          statusNs="claims"
          (changed)="onFilter($event)"
          (reset)="filters.set(empty)"
        />

        <app-data-table [columns]="columns()" [data]="filtered()" [pageSize]="8" [searchable]="false" />
      </div>

      <app-drawer [open]="selected() !== null" [title]="selected()?.number" width="max-w-lg" (closed)="selectedId.set(null)">
        @if (selected(); as sel) {
          <div class="space-y-6">
            <div class="flex items-center gap-3">
              <app-product-icon [product]="sel.product" [box]="44" [size]="22" />
              <div>
                <p class="text-base font-semibold text-heading">{{ t('claims.types.' + sel.type) }}</p>
                <p class="text-sm text-muted">{{ clientName(ins.clients(), sel.clientId) }}</p>
              </div>
              <span class="ml-auto"><app-claim-status-pill [status]="sel.status" /></span>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('claims.columns.amount') }}</p>
                <p class="mt-0.5 text-sm font-semibold text-heading">{{ formatCurrency(sel.amount, lang()) }}</p>
              </div>
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('claims.columns.date') }}</p>
                <p class="mt-0.5 text-sm font-semibold text-heading">{{ formatDate(sel.date, lang()) }}</p>
              </div>
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('claims.detail.policy') }}</p>
                <p class="mt-0.5 text-sm font-semibold text-heading">{{ policyNumber(ins.policies(), sel.policyId) }}</p>
              </div>
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('claims.detail.product') }}</p>
                <p class="mt-0.5 text-sm font-semibold text-heading">{{ t('products.names.' + sel.product) }}</p>
              </div>
            </div>

            <div>
              <h4 class="mb-3 text-sm font-semibold text-heading">{{ t('claims.detail.documents') }}</h4>
              <ul class="space-y-2">
                @for (doc of sel.documents; track doc) {
                  <li class="flex items-center gap-2 rounded-lg border border-themed px-3 py-2 text-sm text-body">
                    <app-icon name="file-text" [size]="16" class="text-muted" />
                    <span class="flex-1 truncate">{{ doc }}</span>
                    <app-icon name="download" [size]="15" class="text-muted" />
                  </li>
                }
              </ul>
            </div>

            <div>
              <h4 class="mb-4 text-sm font-semibold text-heading">{{ t('claims.detail.timeline') }}</h4>
              <app-claim-timeline [events]="sel.timeline" />
            </div>

            @if (next(sel.status).length > 0) {
              <div class="flex flex-wrap gap-2 border-t border-themed pt-4">
                @for (n of next(sel.status); track n) {
                  <button
                    type="button"
                    (click)="advance(sel, n)"
                    [class]="
                      'flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium text-white transition ' +
                      (n === 'negado' ? 'bg-error-500 hover:bg-error-600' : 'bg-brand-500 hover:bg-brand-600')
                    "
                  >
                    <app-icon [name]="n === 'negado' ? 'x' : 'arrow-right'" [size]="16" />
                    {{ t('claims.actions.' + n) }}
                  </button>
                }
              </div>
            }
          </div>
        }
      </app-drawer>

      <!-- cell templates -->
      <ng-template #numberCell let-row><span class="font-medium text-heading">{{ row.number }}</span></ng-template>
      <ng-template #clientCell let-row>{{ clientName(ins.clients(), row.clientId) }}</ng-template>
      <ng-template #productCell let-row>
        <span class="flex items-center gap-2">
          <app-product-icon [product]="row.product" [box]="26" [size]="14" />
          {{ t('products.names.' + row.product) }}
        </span>
      </ng-template>
      <ng-template #typeCell let-row>{{ t('claims.types.' + row.type) }}</ng-template>
      <ng-template #amountCell let-row><span class="tabular-nums">{{ formatCurrency(row.amount, lang()) }}</span></ng-template>
      <ng-template #dateCell let-row><span class="text-muted">{{ formatDate(row.date, lang()) }}</span></ng-template>
      <ng-template #statusCell let-row><app-claim-status-pill [status]="row.status" /></ng-template>
      <ng-template #actionsCell let-row>
        <button
          type="button"
          (click)="selectedId.set(row.id)"
          class="rounded-lg p-1.5 text-muted hover:bg-gray-100 hover:text-brand-600 dark:hover:bg-gray-800"
          [attr.aria-label]="t('common.details')"
        >
          <app-icon name="chevron-right" [size]="18" />
        </button>
      </ng-template>
    </ng-container>
  `,
})
export class ClaimsPageComponent {
  protected ins = inject(InsuranceService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  protected formatCurrency = formatCurrency;
  protected formatDate = formatDate;
  protected clientName = clientName;
  protected policyNumber = policyNumber;
  protected readonly statuses = CLAIM_STATUSES;
  protected readonly empty = EMPTY_CLAIM_FILTERS;

  private langSig = signal(this.transloco.getActiveLang());
  protected lang = this.langSig.asReadonly();

  protected filters = signal<ClaimFilters>(EMPTY_CLAIM_FILTERS);
  protected selectedId = signal<number | null>(null);

  protected filtered = computed(() => filterClaims(this.ins.claims(), this.ins.clients(), this.filters()));
  protected selected = computed(() => this.ins.claims().find((c) => c.id === this.selectedId()) ?? null);

  protected next = (status: ClaimStatus) => NEXT[status];

  @ViewChild('numberCell', { static: true }) numberCell!: TemplateRef<{ $implicit: Claim }>;
  @ViewChild('clientCell', { static: true }) clientCell!: TemplateRef<{ $implicit: Claim }>;
  @ViewChild('productCell', { static: true }) productCell!: TemplateRef<{ $implicit: Claim }>;
  @ViewChild('typeCell', { static: true }) typeCell!: TemplateRef<{ $implicit: Claim }>;
  @ViewChild('amountCell', { static: true }) amountCell!: TemplateRef<{ $implicit: Claim }>;
  @ViewChild('dateCell', { static: true }) dateCell!: TemplateRef<{ $implicit: Claim }>;
  @ViewChild('statusCell', { static: true }) statusCell!: TemplateRef<{ $implicit: Claim }>;
  @ViewChild('actionsCell', { static: true }) actionsCell!: TemplateRef<{ $implicit: Claim }>;

  protected columns = computed<DataColumn<Claim>[]>(() => {
    this.langSig();
    const t = (k: string) => this.transloco.translate(k);
    return [
      { key: 'number', header: t('claims.columns.number'), cell: this.numberCell },
      { key: 'clientId', header: t('claims.columns.client'), cell: this.clientCell },
      { key: 'product', header: t('claims.columns.product'), cell: this.productCell },
      { key: 'type', header: t('claims.columns.type'), cell: this.typeCell },
      { key: 'amount', header: t('claims.columns.amount'), cell: this.amountCell },
      { key: 'date', header: t('claims.columns.date'), cell: this.dateCell },
      { key: 'status', header: t('claims.columns.status'), cell: this.statusCell },
      { key: 'actions', header: '', sortable: false, cell: this.actionsCell },
    ];
  });

  constructor() {
    usePageTitle('claims.title');
    this.transloco.langChanges$.subscribe((l) => this.langSig.set(l));
  }

  onFilter(patch: FilterPatch) {
    this.filters.update((f) => ({ ...f, ...patch }) as ClaimFilters);
  }

  advance(sel: Claim, next: ClaimStatus) {
    this.ins.setClaimStatus(sel.id, next);
    this.ui.notifySuccess(this.transloco.translate('claims.statusUpdated', { status: this.transloco.translate('claims.statuses.' + next) }));
  }
}
