import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { formatDate } from '@app/lib/format';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { ClaimEvent } from '@app/data/types';

const ICON: Record<string, { icon: string; color: string }> = {
  registrado: { icon: 'file-text', color: 'text-brand-500 bg-brand-50 dark:bg-brand-500/15' },
  aberto: { icon: 'folder', color: 'text-brand-500 bg-brand-50 dark:bg-brand-500/15' },
  analise: { icon: 'clock', color: 'text-warning-600 bg-warning-50 dark:bg-warning-500/15' },
  aprovado: { icon: 'thumbs-up', color: 'text-success-600 bg-success-50 dark:bg-success-500/15' },
  negado: { icon: 'x-circle', color: 'text-error-500 bg-error-50 dark:bg-error-500/15' },
  pago: { icon: 'check-circle', color: 'text-success-600 bg-success-50 dark:bg-success-500/15' },
};

@Component({
  selector: 'app-claim-timeline',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="relative space-y-5 border-l border-themed pl-6" *transloco="let t">
      @for (ev of events; track $index; let i = $index) {
        @let cfg = iconFor(ev.status);
        <li class="relative">
          <span [class]="'absolute -left-[34px] flex h-6 w-6 items-center justify-center rounded-full ' + cfg.color">
            <app-icon [name]="cfg.icon" [size]="13" [strokeWidth]="2.2" />
          </span>
          <p [class]="'text-sm font-medium ' + (i === events.length - 1 ? 'text-heading' : 'text-body')">
            {{ t('claims.timeline.' + ev.status) }}
          </p>
          <p class="mt-0.5 text-xs text-muted">{{ formatDate(ev.date, lang()) }}</p>
        </li>
      }
    </ol>
  `,
})
export class ClaimTimelineComponent {
  @Input({ required: true }) events: ClaimEvent[] = [];

  private transloco = inject(TranslocoService);
  protected iconFor = (status: string) => ICON[status] ?? ICON['aberto'];
  protected formatDate = formatDate;
  protected lang = () => this.transloco.getActiveLang();
}
