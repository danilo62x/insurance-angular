import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import type { ApexOptions } from 'apexcharts';
import { usePageTitle } from '@app/core/page-title';
import { InsuranceService } from '@app/core/services/insurance.service';
import { metrics, premiumByProduct, upcomingRenewals, recentPolicies, clientName } from '@app/data/query';
import { getProduct } from '@app/data/products';
import {
  formatCurrency,
  formatCurrencyShort,
  formatDate,
  formatMonth,
  daysUntil,
  lossRatioColor,
} from '@app/lib/format';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { KpiCardComponent } from '@app/components/ins/kpi-card.component';
import { ProductIconComponent } from '@app/components/ins/product-icon.component';
import { PolicyStatusPillComponent } from '@app/components/ins/status-pill.component';
import { ApexChartComponent } from '@app/components/ui/apex-chart.component';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    RouterLink,
    TranslocoModule,
    PageHeaderComponent,
    KpiCardComponent,
    ProductIconComponent,
    PolicyStatusPillComponent,
    ApexChartComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('dashboard.title')" [subtitle]="t('dashboard.subtitle')" />

      <!-- KPIs -->
      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <app-kpi-card [title]="t('dashboard.kpi.activePolicies')" [value]="'' + m().activePolicies" icon="shield-check" accent="brand" trend="up" trendValue="6.2%" />
        <app-kpi-card [title]="t('dashboard.kpi.premium')" [value]="formatCurrency(m().totalPremium, lang())" icon="dollar" accent="success" trend="up" trendValue="4.1%" />
        <app-kpi-card [title]="t('dashboard.kpi.openClaims')" [value]="'' + m().openClaims" icon="file-text" accent="warning" [hint]="t('dashboard.kpi.openClaimsHint')" />
        <app-kpi-card [title]="t('dashboard.kpi.renewals')" [value]="'' + m().upcomingRenewals" icon="calendar" accent="info" [hint]="t('dashboard.kpi.renewalsHint')" />
      </div>

      <!-- Charts -->
      <div class="mt-6 grid gap-6 lg:grid-cols-3">
        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm lg:col-span-2">
          <div class="mb-2 flex items-center justify-between">
            <h3 class="text-base font-semibold text-heading">{{ t('dashboard.premiumChartTitle') }}</h3>
          </div>
          <app-apex-chart type="area" [series]="$any(areaSeries())" [options]="areaOptions()" [height]="320" />
        </div>
        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
          <h3 class="mb-2 text-base font-semibold text-heading">{{ t('dashboard.byProductTitle') }}</h3>
          <app-apex-chart type="donut" [series]="$any(donutSeries())" [options]="donutOptions()" [height]="320" />
        </div>
      </div>

      <div class="mt-6 grid gap-6 lg:grid-cols-3">
        <!-- Loss ratio -->
        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
          <h3 class="text-base font-semibold text-heading">{{ t('dashboard.lossRatioTitle') }}</h3>
          <app-apex-chart type="radialBar" [series]="$any([m().lossRatio])" [options]="radialOptions()" [height]="260" />
          <p [class]="'text-center text-sm font-medium ' + lossRatioColor(m().lossRatio)">
            {{ m().lossRatio < 60 ? t('dashboard.lossHealthy') : m().lossRatio < 80 ? t('dashboard.lossWatch') : t('dashboard.lossHigh') }}
          </p>
        </div>

        <!-- Upcoming renewals -->
        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
          <div class="mb-4 flex items-center justify-between">
            <h3 class="text-base font-semibold text-heading">{{ t('dashboard.renewalsTitle') }}</h3>
            <a routerLink="/app/apolices" class="text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400">
              {{ t('common.viewAll') }}
            </a>
          </div>
          <ul class="space-y-3">
            @for (p of renewals().slice(0, 5); track p.id) {
              <li class="flex items-center gap-3">
                <app-product-icon [product]="p.product" />
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-medium text-heading">{{ clientName(ins.clients(), p.clientId) }}</p>
                  <p class="text-xs text-muted">{{ p.number }}</p>
                </div>
                <span class="shrink-0 text-xs font-medium text-warning-600 dark:text-warning-500">
                  {{ t('dashboard.inDays', { count: daysUntil(p.endDate) }) }}
                </span>
              </li>
            }
            @if (renewals().length === 0) {
              <li class="py-6 text-center text-sm text-muted">{{ t('dashboard.noRenewals') }}</li>
            }
          </ul>
        </div>

        <!-- By-product breakdown -->
        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
          <h3 class="mb-4 text-base font-semibold text-heading">{{ t('dashboard.portfolioTitle') }}</h3>
          <ul class="space-y-3">
            @for (s of byProduct(); track s.product) {
              <li class="flex items-center gap-3">
                <app-product-icon [product]="s.product" />
                <div class="flex-1">
                  <div class="flex items-center justify-between text-sm">
                    <span class="font-medium text-heading">{{ t('products.names.' + s.product) }}</span>
                    <span class="text-muted">{{ s.count }}</span>
                  </div>
                  <p class="text-xs text-muted">{{ formatCurrency(s.premium, lang()) }}</p>
                </div>
              </li>
            }
          </ul>
        </div>
      </div>

      <!-- Recent policies -->
      <div class="mt-6 surface-card overflow-hidden rounded-2xl border shadow-theme-sm">
        <div class="flex items-center justify-between border-b border-themed px-5 py-4">
          <h3 class="text-base font-semibold text-heading">{{ t('dashboard.recentTitle') }}</h3>
          <a routerLink="/app/apolices" class="text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400">
            {{ t('common.viewAll') }}
          </a>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-themed text-muted">
                <th class="px-5 py-3 font-medium">{{ t('policies.columns.number') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('policies.columns.client') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('policies.columns.product') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('policies.columns.premium') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('policies.columns.status') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (p of recent(); track p.id) {
                <tr class="border-b border-themed last:border-0">
                  <td class="px-5 py-3 font-medium text-heading">{{ p.number }}</td>
                  <td class="px-5 py-3 text-body">{{ clientName(ins.clients(), p.clientId) }}</td>
                  <td class="px-5 py-3">
                    <span class="flex items-center gap-2 text-body">
                      <app-product-icon [product]="p.product" [box]="26" [size]="14" />
                      {{ t('products.names.' + p.product) }}
                    </span>
                  </td>
                  <td class="px-5 py-3 tabular-nums text-body">{{ formatCurrency(p.premium, lang()) }}</td>
                  <td class="px-5 py-3"><app-policy-status-pill [status]="p.status" /></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </ng-container>
  `,
})
export class DashboardPageComponent {
  protected ins = inject(InsuranceService);
  private transloco = inject(TranslocoService);

  protected formatCurrency = formatCurrency;
  protected clientName = clientName;
  protected daysUntil = daysUntil;
  protected lossRatioColor = lossRatioColor;

  private langSig = signal(this.transloco.getActiveLang());
  protected lang = this.langSig.asReadonly();

  protected m = computed(() => metrics(this.ins.policies(), this.ins.claims()));
  protected byProduct = computed(() => premiumByProduct(this.ins.policies()));
  protected renewals = computed(() => upcomingRenewals(this.ins.policies()));
  protected recent = computed(() => recentPolicies(this.ins.policies()));

  // Premium vs claims area chart
  protected areaSeries = computed(() => {
    const series = this.ins.premiumSeries();
    return [
      { name: this.transloco.translate('dashboard.premiumWritten'), data: series.map((p) => Math.round(p.premium)) },
      { name: this.transloco.translate('dashboard.claimsPaid'), data: series.map((p) => Math.round(p.claims)) },
    ];
  });

  protected areaOptions = computed<ApexOptions>(() => {
    const lang = this.langSig();
    const series = this.ins.premiumSeries();
    return {
      chart: { type: 'area', stacked: false },
      colors: ['#465fff', '#f04438'],
      fill: { type: 'gradient', gradient: { opacityFrom: 0.4, opacityTo: 0.05 } },
      xaxis: {
        categories: series.map((p) => formatMonth(p.date, lang)),
        labels: { rotate: 0, hideOverlappingLabels: true },
      },
      yaxis: { labels: { formatter: (v: number) => formatCurrencyShort(v, lang) } },
    };
  });

  // By-product donut
  protected donutOptions = computed<ApexOptions>(() => {
    const bp = this.byProduct();
    return {
      labels: bp.map((s) => this.transloco.translate('products.names.' + s.product)),
      colors: bp.map((s) => getProduct(s.product).color),
      legend: { position: 'bottom' },
      plotOptions: { pie: { donut: { size: '68%' } } },
      dataLabels: { enabled: false },
    };
  });
  protected donutSeries = computed(() => this.byProduct().map((s) => Math.round(s.premium)));

  // Loss ratio radial
  protected radialOptions = computed<ApexOptions>(() => {
    const lr = this.m().lossRatio;
    return {
      chart: { type: 'radialBar' },
      colors: [lr < 60 ? '#12b76a' : lr < 80 ? '#f79009' : '#f04438'],
      plotOptions: {
        radialBar: {
          hollow: { size: '62%' },
          dataLabels: {
            name: { offsetY: 22, color: '#98a2b3', fontSize: '13px' },
            value: { offsetY: -18, fontSize: '28px', fontWeight: 700, formatter: (v: number) => `${v}%` },
          },
        },
      },
      labels: [this.transloco.translate('dashboard.lossRatio')],
    };
  });

  constructor() {
    usePageTitle('dashboard.title');
    this.transloco.langChanges$.subscribe((l) => this.langSig.set(l));
  }
}
