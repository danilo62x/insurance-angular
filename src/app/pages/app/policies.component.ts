import { ChangeDetectionStrategy, Component, ViewChild, TemplateRef, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { InsuranceService } from '@app/core/services/insurance.service';
import { UiService } from '@app/core/services/ui.service';
import { filterPolicies, EMPTY_POLICY_FILTERS, clientName, claimsForPolicy, type PolicyFilters } from '@app/data/query';
import { formatCurrency, formatDate } from '@app/lib/format';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { FilterBarComponent, type FilterPatch } from '@app/components/ins/filter-bar.component';
import { ProductIconComponent } from '@app/components/ins/product-icon.component';
import { PolicyStatusPillComponent, ClaimStatusPillComponent } from '@app/components/ins/status-pill.component';
import { CoverageListComponent } from '@app/components/ins/coverage-list.component';
import { DataTableComponent, type DataColumn } from '@app/components/ui/data-table.component';
import { DrawerComponent } from '@app/components/ui/drawer.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { Policy, PolicyStatus } from '@app/data/types';

const POLICY_STATUSES: PolicyStatus[] = ['ativa', 'pendente', 'vencida', 'cancelada'];

@Component({
  selector: 'app-policies-page',
  standalone: true,
  imports: [
    TranslocoModule,
    PageHeaderComponent,
    FilterBarComponent,
    ProductIconComponent,
    PolicyStatusPillComponent,
    ClaimStatusPillComponent,
    CoverageListComponent,
    DataTableComponent,
    DrawerComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('policies.title')" [subtitle]="t('policies.subtitle')" />

      <div class="space-y-5">
        <app-filter-bar
          [query]="filters().query"
          [product]="filters().product"
          [status]="filters().status"
          [statuses]="statuses"
          statusNs="policies"
          (changed)="onFilter($event)"
          (reset)="filters.set(empty)"
        />

        <app-data-table [columns]="columns()" [data]="filtered()" [pageSize]="8" [searchable]="false" />
      </div>

      <app-drawer [open]="selected() !== null" [title]="selected()?.number" width="max-w-lg" (closed)="selected.set(null)">
        @if (selected(); as sel) {
          <div class="space-y-6">
            <div class="flex items-center gap-3">
              <app-product-icon [product]="sel.product" [box]="44" [size]="22" />
              <div>
                <p class="text-base font-semibold text-heading">{{ t('products.names.' + sel.product) }}</p>
                <p class="text-sm text-muted">{{ clientName(ins.clients(), sel.clientId) }}</p>
              </div>
              <span class="ml-auto"><app-policy-status-pill [status]="sel.status" /></span>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('policies.columns.premium') }}</p>
                <p class="mt-0.5 text-sm font-semibold text-heading">{{ formatCurrency(sel.premium, lang()) }}</p>
              </div>
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('policies.detail.insured') }}</p>
                <p class="mt-0.5 text-sm font-semibold text-heading">{{ formatCurrency(sel.insuredAmount, lang()) }}</p>
              </div>
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('policies.detail.start') }}</p>
                <p class="mt-0.5 text-sm font-semibold text-heading">{{ formatDate(sel.startDate, lang()) }}</p>
              </div>
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('policies.detail.end') }}</p>
                <p class="mt-0.5 text-sm font-semibold text-heading">{{ formatDate(sel.endDate, lang()) }}</p>
              </div>
            </div>

            <div>
              <h4 class="mb-3 text-sm font-semibold text-heading">{{ t('products.coveragesTitle') }}</h4>
              <app-coverage-list [items]="sel.coverages" />
            </div>

            <div>
              <h4 class="mb-3 text-sm font-semibold text-heading">{{ t('policies.detail.installments') }}</h4>
              <ul class="divide-y divide-themed rounded-xl border border-themed">
                @for (inst of sel.installments.slice(0, 6); track inst.number) {
                  <li class="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span class="text-muted">{{ t('policies.detail.installment', { n: inst.number }) }}</span>
                    <span class="text-body">{{ formatDate(inst.dueDate, lang()) }}</span>
                    <span class="tabular-nums text-heading">{{ formatCurrency(inst.amount, lang()) }}</span>
                    <span [class]="inst.paid ? 'text-success-600 dark:text-success-500' : 'text-warning-600 dark:text-warning-500'">
                      {{ inst.paid ? t('finance.statuses.pago') : t('finance.statuses.pendente') }}
                    </span>
                  </li>
                }
              </ul>
            </div>

            @if (policyClaims().length > 0) {
              <div>
                <h4 class="mb-3 text-sm font-semibold text-heading">{{ t('policies.detail.claims') }}</h4>
                <ul class="space-y-2">
                  @for (cl of policyClaims(); track cl.id) {
                    <li class="flex items-center justify-between rounded-lg border border-themed px-4 py-2.5 text-sm">
                      <span class="font-medium text-heading">{{ cl.number }}</span>
                      <span class="text-muted">{{ t('claims.types.' + cl.type) }}</span>
                      <app-claim-status-pill [status]="cl.status" />
                    </li>
                  }
                </ul>
              </div>
            }

            <div class="flex flex-wrap gap-2 border-t border-themed pt-4">
              @if (sel.status !== 'ativa') {
                <button
                  type="button"
                  (click)="activate(sel)"
                  class="flex h-10 items-center gap-2 rounded-lg bg-success-500 px-4 text-sm font-medium text-white transition hover:bg-success-600"
                >
                  <app-icon name="check" [size]="16" /> {{ t('policies.activate') }}
                </button>
              }
              @if (sel.status !== 'cancelada') {
                <button
                  type="button"
                  (click)="cancel(sel)"
                  class="flex h-10 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-error-600 transition hover:bg-error-50 dark:hover:bg-error-500/10"
                >
                  <app-icon name="x" [size]="16" /> {{ t('policies.cancel') }}
                </button>
              }
            </div>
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
      <ng-template #premiumCell let-row><span class="tabular-nums">{{ formatCurrency(row.premium, lang()) }}</span></ng-template>
      <ng-template #validityCell let-row><span class="text-muted">{{ formatDate(row.endDate, lang()) }}</span></ng-template>
      <ng-template #statusCell let-row><app-policy-status-pill [status]="row.status" /></ng-template>
      <ng-template #actionsCell let-row>
        <button
          type="button"
          (click)="selected.set(row)"
          class="rounded-lg p-1.5 text-muted hover:bg-gray-100 hover:text-brand-600 dark:hover:bg-gray-800"
          [attr.aria-label]="t('common.details')"
        >
          <app-icon name="chevron-right" [size]="18" />
        </button>
      </ng-template>
    </ng-container>
  `,
})
export class PoliciesPageComponent {
  protected ins = inject(InsuranceService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  protected formatCurrency = formatCurrency;
  protected formatDate = formatDate;
  protected clientName = clientName;
  protected readonly statuses = POLICY_STATUSES;
  protected readonly empty = EMPTY_POLICY_FILTERS;

  private langSig = signal(this.transloco.getActiveLang());
  protected lang = this.langSig.asReadonly();

  protected filters = signal<PolicyFilters>(EMPTY_POLICY_FILTERS);
  protected selected = signal<Policy | null>(null);

  protected filtered = computed(() => filterPolicies(this.ins.policies(), this.ins.clients(), this.filters()));
  protected policyClaims = computed(() => {
    const sel = this.selected();
    return sel ? claimsForPolicy(this.ins.claims(), sel.id) : [];
  });

  @ViewChild('numberCell', { static: true }) numberCell!: TemplateRef<{ $implicit: Policy }>;
  @ViewChild('clientCell', { static: true }) clientCell!: TemplateRef<{ $implicit: Policy }>;
  @ViewChild('productCell', { static: true }) productCell!: TemplateRef<{ $implicit: Policy }>;
  @ViewChild('premiumCell', { static: true }) premiumCell!: TemplateRef<{ $implicit: Policy }>;
  @ViewChild('validityCell', { static: true }) validityCell!: TemplateRef<{ $implicit: Policy }>;
  @ViewChild('statusCell', { static: true }) statusCell!: TemplateRef<{ $implicit: Policy }>;
  @ViewChild('actionsCell', { static: true }) actionsCell!: TemplateRef<{ $implicit: Policy }>;

  protected columns = computed<DataColumn<Policy>[]>(() => {
    this.langSig();
    const t = (k: string) => this.transloco.translate(k);
    return [
      { key: 'number', header: t('policies.columns.number'), cell: this.numberCell },
      { key: 'clientId', header: t('policies.columns.client'), cell: this.clientCell },
      { key: 'product', header: t('policies.columns.product'), cell: this.productCell },
      { key: 'premium', header: t('policies.columns.premium'), cell: this.premiumCell },
      { key: 'endDate', header: t('policies.columns.validity'), cell: this.validityCell },
      { key: 'status', header: t('policies.columns.status'), cell: this.statusCell },
      { key: 'actions', header: '', sortable: false, cell: this.actionsCell },
    ];
  });

  constructor() {
    usePageTitle('policies.title');
    this.transloco.langChanges$.subscribe((l) => this.langSig.set(l));
  }

  onFilter(patch: FilterPatch) {
    this.filters.update((f) => ({ ...f, ...patch }) as PolicyFilters);
  }

  activate(sel: Policy) {
    this.ins.setPolicyStatus(sel.id, 'ativa');
    this.selected.set({ ...sel, status: 'ativa' });
    this.ui.notifySuccess(this.transloco.translate('policies.activatedToast'));
  }

  cancel(sel: Policy) {
    this.ins.setPolicyStatus(sel.id, 'cancelada');
    this.selected.set({ ...sel, status: 'cancelada' });
    this.ui.notifySuccess(this.transloco.translate('policies.cancelledToast'));
  }
}
