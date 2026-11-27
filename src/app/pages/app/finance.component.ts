import { ChangeDetectionStrategy, Component, ViewChild, TemplateRef, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { InsuranceService } from '@app/core/services/insurance.service';
import { financeTotals, clientName, policyNumber } from '@app/data/query';
import { formatCurrency, formatDate } from '@app/lib/format';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { KpiCardComponent } from '@app/components/ins/kpi-card.component';
import { BadgeComponent } from '@app/components/ui/badge.component';
import { DataTableComponent, type DataColumn } from '@app/components/ui/data-table.component';
import { TabsComponent, type TabItem } from '@app/components/ui/tabs.component';
import type { Payment, PaymentStatus } from '@app/data/types';

const STATUS_COLOR: Record<PaymentStatus, 'success' | 'warning' | 'error'> = {
  pago: 'success',
  pendente: 'warning',
  atrasado: 'error',
};

@Component({
  selector: 'app-finance-page',
  standalone: true,
  imports: [
    TranslocoModule,
    PageHeaderComponent,
    KpiCardComponent,
    BadgeComponent,
    DataTableComponent,
    TabsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('finance.title')" [subtitle]="t('finance.subtitle')" />

      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <app-kpi-card [title]="t('finance.kpi.received')" [value]="formatCurrency(totals().premiumsPaid, lang())" icon="check-circle" accent="success" />
        <app-kpi-card [title]="t('finance.kpi.pending')" [value]="formatCurrency(totals().premiumsPending, lang())" icon="clock" accent="warning" />
        <app-kpi-card [title]="t('finance.kpi.overdue')" [value]="formatCurrency(totals().premiumsOverdue, lang())" icon="alert-triangle" accent="error" />
        <app-kpi-card [title]="t('finance.kpi.commissions')" [value]="formatCurrency(totals().commissions, lang())" icon="percent" accent="brand" />
      </div>

      <div class="mt-6 surface-card rounded-2xl border p-5 shadow-theme-sm">
        <app-tabs [tabs]="tabs()" [value]="tab()" (onChange)="tab.set($event)">
          @if (tab() === 0) {
            <app-data-table [columns]="columns()" [data]="premiums()" [pageSize]="8" />
          } @else {
            <app-data-table [columns]="columns()" [data]="commissions()" [pageSize]="8" />
          }
        </app-tabs>
      </div>

      <!-- cell templates -->
      <ng-template #policyCell let-row><span class="font-medium text-heading">{{ policyNumber(ins.policies(), row.policyId) }}</span></ng-template>
      <ng-template #clientCell let-row>{{ clientName(ins.clients(), row.clientId) }}</ng-template>
      <ng-template #dateCell let-row><span class="text-muted">{{ formatDate(row.date, lang()) }}</span></ng-template>
      <ng-template #amountCell let-row><span class="tabular-nums text-heading">{{ formatCurrency(row.amount, lang()) }}</span></ng-template>
      <ng-template #statusCell let-row><app-badge [color]="statusColor(row.status)">{{ t('finance.statuses.' + row.status) }}</app-badge></ng-template>
    </ng-container>
  `,
})
export class FinancePageComponent {
  protected ins = inject(InsuranceService);
  private transloco = inject(TranslocoService);

  protected formatCurrency = formatCurrency;
  protected formatDate = formatDate;
  protected clientName = clientName;
  protected policyNumber = policyNumber;
  protected statusColor = (s: PaymentStatus) => STATUS_COLOR[s];

  private langSig = signal(this.transloco.getActiveLang());
  protected lang = this.langSig.asReadonly();

  protected tab = signal(0);

  protected totals = computed(() => financeTotals(this.ins.payments()));
  protected premiums = computed(() => this.ins.payments().filter((p) => p.kind === 'premio'));
  protected commissions = computed(() => this.ins.payments().filter((p) => p.kind === 'comissao'));

  protected tabs = computed<TabItem[]>(() => {
    this.langSig();
    return [
      { label: this.transloco.translate('finance.tabs.premiums'), icon: 'dollar' },
      { label: this.transloco.translate('finance.tabs.commissions'), icon: 'percent' },
    ];
  });

  @ViewChild('policyCell', { static: true }) policyCell!: TemplateRef<{ $implicit: Payment }>;
  @ViewChild('clientCell', { static: true }) clientCell!: TemplateRef<{ $implicit: Payment }>;
  @ViewChild('dateCell', { static: true }) dateCell!: TemplateRef<{ $implicit: Payment }>;
  @ViewChild('amountCell', { static: true }) amountCell!: TemplateRef<{ $implicit: Payment }>;
  @ViewChild('statusCell', { static: true }) statusCell!: TemplateRef<{ $implicit: Payment }>;

  protected columns = computed<DataColumn<Payment>[]>(() => {
    this.langSig();
    const t = (k: string) => this.transloco.translate(k);
    return [
      { key: 'policyId', header: t('finance.columns.policy'), cell: this.policyCell },
      { key: 'clientId', header: t('finance.columns.client'), cell: this.clientCell },
      { key: 'date', header: t('finance.columns.date'), cell: this.dateCell },
      { key: 'amount', header: t('finance.columns.amount'), cell: this.amountCell },
      { key: 'status', header: t('finance.columns.status'), cell: this.statusCell },
    ];
  });

  constructor() {
    usePageTitle('finance.title');
    this.transloco.langChanges$.subscribe((l) => this.langSig.set(l));
  }
}
