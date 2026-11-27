import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { BadgeComponent } from '@app/components/ui/badge.component';
import type { ClaimStatus, PolicyStatus } from '@app/data/types';

type Color = 'brand' | 'success' | 'warning' | 'error' | 'gray';

const POLICY_MAP: Record<PolicyStatus, { color: Color; icon: string }> = {
  ativa: { color: 'success', icon: 'check-circle' },
  pendente: { color: 'warning', icon: 'clock' },
  vencida: { color: 'error', icon: 'alert-triangle' },
  cancelada: { color: 'gray', icon: 'x-circle' },
};

const CLAIM_MAP: Record<ClaimStatus, { color: Color; icon: string }> = {
  aberto: { color: 'brand', icon: 'file-text' },
  analise: { color: 'warning', icon: 'clock' },
  aprovado: { color: 'success', icon: 'thumbs-up' },
  negado: { color: 'error', icon: 'x-circle' },
  pago: { color: 'success', icon: 'check-circle' },
};

@Component({
  selector: 'app-policy-status-pill',
  standalone: true,
  imports: [TranslocoModule, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-badge [color]="cfg.color" [icon]="cfg.icon">{{ 'policies.statuses.' + status | transloco }}</app-badge>
  `,
})
export class PolicyStatusPillComponent {
  @Input({ required: true }) set status(v: PolicyStatus) {
    this._status = v;
    this.cfg = POLICY_MAP[v];
  }
  get status() {
    return this._status;
  }
  private _status: PolicyStatus = 'ativa';
  protected cfg = POLICY_MAP['ativa'];
}

@Component({
  selector: 'app-claim-status-pill',
  standalone: true,
  imports: [TranslocoModule, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-badge [color]="cfg.color" [icon]="cfg.icon">{{ 'claims.statuses.' + status | transloco }}</app-badge>
  `,
})
export class ClaimStatusPillComponent {
  @Input({ required: true }) set status(v: ClaimStatus) {
    this._status = v;
    this.cfg = CLAIM_MAP[v];
  }
  get status() {
    return this._status;
  }
  private _status: ClaimStatus = 'aberto';
  protected cfg = CLAIM_MAP['aberto'];
}
