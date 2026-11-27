import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { AuthService } from '@app/core/services/auth.service';
import { UiService } from '@app/core/services/ui.service';
import { InsuranceService } from '@app/core/services/insurance.service';
import { formatCurrency } from '@app/lib/format';
import { LANGUAGES } from '@app/core/transloco-loader';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { TabsComponent, type TabItem } from '@app/components/ui/tabs.component';
import { SwitchToggleComponent } from '@app/components/ui/switch-toggle.component';
import { FormFieldComponent } from '@app/components/ui/form-field.component';
import { ProductIconComponent } from '@app/components/ins/product-icon.component';

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslocoModule,
    PageHeaderComponent,
    TabsComponent,
    SwitchToggleComponent,
    FormFieldComponent,
    ProductIconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('settings.title')" [subtitle]="t('settings.subtitle')" />

      <div class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6">
        <app-tabs [tabs]="tabs()" [value]="tab()" (onChange)="tab.set($event)">
          @switch (tab()) {
            @case (0) {
              <!-- Profile -->
              <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" class="max-w-lg space-y-5">
                <app-form-field name="name" [label]="t('settings.profile.name')" [control]="$any(profileForm.get('name'))" />
                <app-form-field name="email" type="email" [label]="t('settings.profile.email')" [control]="$any(profileForm.get('email'))" />
                <app-form-field name="role" [label]="t('settings.profile.role')" [control]="$any(profileForm.get('role'))" />
                <div>
                  <label class="mb-2 block text-sm font-medium text-heading">{{ t('settings.profile.language') }}</label>
                  <select
                    [value]="lang()"
                    (change)="changeLang($event)"
                    class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
                  >
                    @for (l of languages; track l.code) {
                      <option [value]="l.code">{{ l.label }}</option>
                    }
                  </select>
                </div>
                <div class="flex items-center justify-between rounded-xl border border-themed p-4">
                  <div>
                    <p class="text-sm font-medium text-heading">{{ t('settings.profile.darkMode') }}</p>
                    <p class="text-xs text-muted">{{ t('settings.profile.darkModeHint') }}</p>
                  </div>
                  <app-switch-toggle [checked]="ui.darkMode()" (checkedChange)="ui.setDarkMode($event)" />
                </div>
                <button type="submit" class="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600">
                  {{ t('common.save') }}
                </button>
              </form>
            }
            @case (1) {
              <!-- Brokerage -->
              <form [formGroup]="brokerageForm" (ngSubmit)="notifySaved()" class="max-w-lg space-y-5">
                <app-form-field name="brokerage" [label]="t('settings.brokerage.name')" [control]="$any(brokerageForm.get('brokerage'))" />
                <app-form-field name="susep" [label]="t('settings.brokerage.susep')" [control]="$any(brokerageForm.get('susep'))" />
                <app-form-field name="phone" [label]="t('settings.brokerage.phone')" [control]="$any(brokerageForm.get('phone'))" />
                <button type="submit" class="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600">
                  {{ t('common.save') }}
                </button>
              </form>
            }
            @case (2) {
              <!-- Products -->
              <div class="space-y-3">
                <p class="text-sm text-muted">{{ t('settings.products.hint') }}</p>
                @for (p of ins.products(); track p.type) {
                  <div class="flex items-center gap-4 rounded-xl border border-themed p-4">
                    <app-product-icon [product]="p.type" [box]="40" [size]="20" />
                    <div class="flex-1">
                      <p class="text-sm font-medium text-heading">{{ t('products.names.' + p.type) }}</p>
                      <p class="text-xs text-muted">
                        {{ formatCurrency(p.premiumFrom, lang()) }} – {{ formatCurrency(p.premiumTo, lang()) }} {{ t('common.perMonth') }}
                      </p>
                    </div>
                    <app-switch-toggle [checked]="true" (checkedChange)="notifySaved()" />
                  </div>
                }
              </div>
            }
            @default {
              <!-- Notifications -->
              <div class="max-w-lg space-y-3">
                @for (key of notifKeys; track key) {
                  <div class="flex items-center justify-between rounded-xl border border-themed p-4">
                    <div>
                      <p class="text-sm font-medium text-heading">{{ t('settings.notifications.' + key + '.title') }}</p>
                      <p class="text-xs text-muted">{{ t('settings.notifications.' + key + '.desc') }}</p>
                    </div>
                    <app-switch-toggle [checked]="notifs()[key]" (checkedChange)="setNotif(key, $event)" />
                  </div>
                }
              </div>
            }
          }
        </app-tabs>
      </div>
    </ng-container>
  `,
})
export class SettingsPageComponent {
  protected ins = inject(InsuranceService);
  protected ui = inject(UiService);
  private auth = inject(AuthService);
  private transloco = inject(TranslocoService);
  private fb = inject(FormBuilder);

  protected formatCurrency = formatCurrency;
  protected readonly languages = LANGUAGES;

  private langSig = signal(this.transloco.getActiveLang());
  protected lang = this.langSig.asReadonly();

  protected tab = signal(0);
  protected notifs = signal<Record<string, boolean>>({
    newQuotes: true,
    claimUpdates: true,
    renewals: true,
    marketing: false,
  });
  protected readonly notifKeys = ['newQuotes', 'claimUpdates', 'renewals', 'marketing'];

  protected profileForm = this.fb.group({
    name: [this.auth.user()?.name ?? ''],
    email: [this.auth.user()?.email ?? ''],
    role: [this.auth.user()?.role ?? ''],
  });

  protected brokerageForm = this.fb.group({
    brokerage: [this.auth.user()?.brokerage ?? ''],
    susep: ['SUSEP 204-1'],
    phone: ['0800 123 4567'],
  });

  protected tabs = computed<TabItem[]>(() => {
    this.langSig();
    return [
      { label: this.transloco.translate('settings.tabs.profile'), icon: 'user' },
      { label: this.transloco.translate('settings.tabs.brokerage'), icon: 'building' },
      { label: this.transloco.translate('settings.tabs.products'), icon: 'layers' },
      { label: this.transloco.translate('settings.tabs.notifications'), icon: 'bell' },
    ];
  });

  constructor() {
    usePageTitle('settings.title');
    this.transloco.langChanges$.subscribe((l) => this.langSig.set(l));
  }

  changeLang(e: Event) {
    const code = (e.target as HTMLSelectElement).value;
    this.transloco.setActiveLang(code);
    try {
      localStorage.setItem('lang', code);
    } catch {}
  }

  saveProfile() {
    this.auth.updateProfile(this.profileForm.getRawValue() as { name: string; email: string; role: string });
    this.notifySaved();
  }

  notifySaved() {
    this.ui.notifySuccess(this.transloco.translate('settings.savedToast'));
  }

  setNotif(key: string, val: boolean) {
    this.notifs.update((n) => ({ ...n, [key]: val }));
  }
}
