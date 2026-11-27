import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { IconComponent } from '@app/components/ui/icon-base.component';

const VALUES = [
  { icon: 'shield-check', key: 'trust' },
  { icon: 'heart-pulse', key: 'care' },
  { icon: 'zap', key: 'agility' },
];

const STATS = [
  { value: '2009', key: 'founded' },
  { value: '+250k', key: 'clients' },
  { value: '480', key: 'team' },
  { value: '26', key: 'states' },
];

@Component({
  selector: 'app-about-page',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8" *transloco="let t">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-4xl font-bold text-heading">{{ t('about.title') }}</h1>
        <p class="mt-4 text-lg text-muted">{{ t('about.subtitle') }}</p>
      </div>

      <div class="mt-12 grid gap-6 rounded-3xl bg-brand-500 p-10 text-white sm:grid-cols-4">
        @for (s of stats; track s.key) {
          <div class="text-center">
            <p class="text-3xl font-bold">{{ s.value }}</p>
            <p class="mt-1 text-sm text-brand-100">{{ t('about.stats.' + s.key) }}</p>
          </div>
        }
      </div>

      <div class="mt-12 grid gap-8 lg:grid-cols-2">
        <div class="surface-card rounded-2xl border p-6 shadow-theme-sm">
          <h2 class="text-xl font-bold text-heading">{{ t('about.missionTitle') }}</h2>
          <p class="mt-3 text-sm text-muted">{{ t('about.missionBody') }}</p>
        </div>
        <div class="surface-card rounded-2xl border p-6 shadow-theme-sm">
          <h2 class="text-xl font-bold text-heading">{{ t('about.visionTitle') }}</h2>
          <p class="mt-3 text-sm text-muted">{{ t('about.visionBody') }}</p>
        </div>
      </div>

      <div class="mt-12">
        <h2 class="text-center text-2xl font-bold text-heading">{{ t('about.valuesTitle') }}</h2>
        <div class="mt-8 grid gap-6 sm:grid-cols-3">
          @for (v of values; track v.key) {
            <div class="surface-card rounded-2xl border p-6 text-center shadow-theme-sm">
              <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                <app-icon [name]="v.icon" [size]="26" />
              </span>
              <h3 class="mt-4 text-lg font-semibold text-heading">{{ t('about.values.' + v.key + '.title') }}</h3>
              <p class="mt-2 text-sm text-muted">{{ t('about.values.' + v.key + '.desc') }}</p>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class AboutPageComponent {
  protected readonly values = VALUES;
  protected readonly stats = STATS;

  constructor() {
    usePageTitle('nav.about');
  }
}
