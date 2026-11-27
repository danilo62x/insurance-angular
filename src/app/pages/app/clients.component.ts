import { ChangeDetectionStrategy, Component, ViewChild, TemplateRef, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { InsuranceService } from '@app/core/services/insurance.service';
import { policiesForClient, claimsForClient } from '@app/data/query';
import { formatCurrency, formatDate } from '@app/lib/format';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { ProductIconComponent } from '@app/components/ins/product-icon.component';
import { PolicyStatusPillComponent, ClaimStatusPillComponent } from '@app/components/ins/status-pill.component';
import { AvatarComponent } from '@app/components/ui/avatar.component';
import { BadgeComponent } from '@app/components/ui/badge.component';
import { DataTableComponent, type DataColumn } from '@app/components/ui/data-table.component';
import { DrawerComponent } from '@app/components/ui/drawer.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { Client } from '@app/data/types';

@Component({
  selector: 'app-clients-page',
  standalone: true,
  imports: [
    TranslocoModule,
    PageHeaderComponent,
    ProductIconComponent,
    PolicyStatusPillComponent,
    ClaimStatusPillComponent,
    AvatarComponent,
    BadgeComponent,
    DataTableComponent,
    DrawerComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('clients.title')" [subtitle]="t('clients.subtitle')" />

      <app-data-table [columns]="columns()" [data]="ins.clients()" [pageSize]="10" />

      <app-drawer [open]="selected() !== null" [title]="selected()?.name" width="max-w-lg" (closed)="selected.set(null)">
        @if (selected(); as sel) {
          <div class="space-y-6">
            <div class="flex items-center gap-4">
              <app-avatar [src]="sel.avatar" [name]="sel.name" size="lg" />
              <div>
                <p class="text-base font-semibold text-heading">{{ sel.name }}</p>
                <p class="text-sm text-muted">{{ t('clients.kinds.' + sel.kind) }} · {{ sel.document }}</p>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('clients.columns.email') }}</p>
                <p class="mt-0.5 truncate text-sm font-semibold text-heading">{{ sel.email }}</p>
              </div>
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('clients.detail.phone') }}</p>
                <p class="mt-0.5 truncate text-sm font-semibold text-heading">{{ sel.phone }}</p>
              </div>
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('clients.columns.location') }}</p>
                <p class="mt-0.5 truncate text-sm font-semibold text-heading">{{ sel.city }} · {{ sel.uf }}</p>
              </div>
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('clients.detail.since') }}</p>
                <p class="mt-0.5 truncate text-sm font-semibold text-heading">{{ formatDate(sel.since, lang()) }}</p>
              </div>
            </div>

            <div>
              <h4 class="mb-3 text-sm font-semibold text-heading">
                {{ t('clients.detail.policies') }} ({{ clientPolicies().length }})
              </h4>
              <ul class="space-y-2">
                @for (p of clientPolicies(); track p.id) {
                  <li class="flex items-center gap-3 rounded-lg border border-themed px-3 py-2.5 text-sm">
                    <app-product-icon [product]="p.product" [box]="28" [size]="14" />
                    <span class="flex-1 font-medium text-heading">{{ p.number }}</span>
                    <span class="tabular-nums text-muted">{{ formatCurrency(p.premium, lang()) }}</span>
                    <app-policy-status-pill [status]="p.status" />
                  </li>
                }
                @if (clientPolicies().length === 0) {
                  <li class="text-sm text-muted">{{ t('clients.detail.noPolicies') }}</li>
                }
              </ul>
            </div>

            <div>
              <h4 class="mb-3 text-sm font-semibold text-heading">
                {{ t('clients.detail.claims') }} ({{ clientClaims().length }})
              </h4>
              <ul class="space-y-2">
                @for (cl of clientClaims(); track cl.id) {
                  <li class="flex items-center gap-3 rounded-lg border border-themed px-3 py-2.5 text-sm">
                    <span class="flex-1 font-medium text-heading">{{ cl.number }}</span>
                    <span class="text-muted">{{ t('claims.types.' + cl.type) }}</span>
                    <app-claim-status-pill [status]="cl.status" />
                  </li>
                }
                @if (clientClaims().length === 0) {
                  <li class="text-sm text-muted">{{ t('clients.detail.noClaims') }}</li>
                }
              </ul>
            </div>
          </div>
        }
      </app-drawer>

      <!-- cell templates -->
      <ng-template #nameCell let-row>
        <span class="flex items-center gap-3">
          <app-avatar [src]="row.avatar" [name]="row.name" size="sm" />
          <span class="font-medium text-heading">{{ row.name }}</span>
        </span>
      </ng-template>
      <ng-template #kindCell let-row>
        <app-badge [color]="row.kind === 'pj' ? 'brand' : 'gray'">{{ t('clients.kinds.' + row.kind) }}</app-badge>
      </ng-template>
      <ng-template #emailCell let-row><span class="text-muted">{{ row.email }}</span></ng-template>
      <ng-template #locationCell let-row>{{ row.city }} · {{ row.uf }}</ng-template>
      <ng-template #policiesCell let-row><span class="tabular-nums">{{ policyCount(row.id) }}</span></ng-template>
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
export class ClientsPageComponent {
  protected ins = inject(InsuranceService);
  private transloco = inject(TranslocoService);

  protected formatCurrency = formatCurrency;
  protected formatDate = formatDate;

  private langSig = signal(this.transloco.getActiveLang());
  protected lang = this.langSig.asReadonly();

  protected selected = signal<Client | null>(null);

  protected clientPolicies = computed(() => {
    const sel = this.selected();
    return sel ? policiesForClient(this.ins.policies(), sel.id) : [];
  });
  protected clientClaims = computed(() => {
    const sel = this.selected();
    return sel ? claimsForClient(this.ins.claims(), sel.id) : [];
  });

  protected policyCount = (id: number) => policiesForClient(this.ins.policies(), id).length;

  @ViewChild('nameCell', { static: true }) nameCell!: TemplateRef<{ $implicit: Client }>;
  @ViewChild('kindCell', { static: true }) kindCell!: TemplateRef<{ $implicit: Client }>;
  @ViewChild('emailCell', { static: true }) emailCell!: TemplateRef<{ $implicit: Client }>;
  @ViewChild('locationCell', { static: true }) locationCell!: TemplateRef<{ $implicit: Client }>;
  @ViewChild('policiesCell', { static: true }) policiesCell!: TemplateRef<{ $implicit: Client }>;
  @ViewChild('actionsCell', { static: true }) actionsCell!: TemplateRef<{ $implicit: Client }>;

  protected columns = computed<DataColumn<Client>[]>(() => {
    this.langSig();
    const t = (k: string) => this.transloco.translate(k);
    return [
      { key: 'name', header: t('clients.columns.name'), cell: this.nameCell },
      { key: 'kind', header: t('clients.columns.kind'), cell: this.kindCell },
      { key: 'email', header: t('clients.columns.email'), cell: this.emailCell },
      { key: 'city', header: t('clients.columns.location'), cell: this.locationCell },
      { key: 'policies', header: t('clients.columns.policies'), sortable: false, cell: this.policiesCell },
      { key: 'actions', header: '', sortable: false, cell: this.actionsCell },
    ];
  });

  constructor() {
    usePageTitle('clients.title');
    this.transloco.langChanges$.subscribe((l) => this.langSig.set(l));
  }
}
