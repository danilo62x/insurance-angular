import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { InsuranceService } from '@app/core/services/insurance.service';
import { UiService } from '@app/core/services/ui.service';
import { QUOTE_STAGES, PRODUCT_TYPES, estimatePremium } from '@app/data/products';
import { quotesByStage } from '@app/data/query';
import { formatCurrency } from '@app/lib/format';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { QuoteCardComponent } from '@app/components/ins/quote-card.component';
import { ModalComponent } from '@app/components/ui/modal.component';
import { FormFieldComponent } from '@app/components/ui/form-field.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { ProductType, Quote, QuoteStage } from '@app/data/types';

@Component({
  selector: 'app-quotes-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslocoModule,
    PageHeaderComponent,
    QuoteCardComponent,
    ModalComponent,
    FormFieldComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('quotes.title')" [subtitle]="t('quotes.subtitle')" [hasAction]="true">
        <button
          type="button"
          (click)="modalOpen.set(true)"
          class="flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <app-icon name="plus" [size]="16" /> {{ t('quotes.new') }}
        </button>
      </app-page-header>

      <div class="flex gap-4 overflow-x-auto pb-4">
        @for (stage of stages; track stage.id) {
          @let list = grouped()[stage.id];
          <div
            (dragover)="onDragOver($event, stage.id)"
            (dragleave)="onDragLeave($event)"
            (drop)="handleDrop(stage.id)"
            [class]="
              'flex w-72 shrink-0 flex-col rounded-2xl border p-3 transition ' +
              (overStage() === stage.id ? 'border-brand-400 bg-brand-50/60 dark:bg-brand-500/10' : 'border-themed surface-card')
            "
          >
            <div class="mb-3 flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="h-2.5 w-2.5 rounded-full" [style.background-color]="stage.color"></span>
                <span class="text-sm font-semibold text-heading">{{ t('quotes.stages.' + stage.id) }}</span>
                <span class="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-muted dark:bg-gray-800">{{ list.length }}</span>
              </div>
            </div>
            <p class="mb-3 text-xs font-medium text-muted">{{ formatCurrency(stageTotal(list), lang()) }}</p>

            <div class="flex flex-1 flex-col gap-2.5 overflow-y-auto no-scrollbar" style="min-height: 80px">
              @for (quote of list; track quote.id) {
                <div class="group/card relative">
                  <app-quote-card
                    [quote]="quote"
                    [dragging]="dragId() === quote.id"
                    (dragStart)="handleDragStart($event, quote.id)"
                    (dragEnd)="onDragEnd()"
                  />
                  @if (quote.stage === 'aceita' || quote.stage === 'enviada') {
                    <button
                      type="button"
                      (click)="convertId.set(quote.id)"
                      class="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 py-1.5 text-xs font-medium text-brand-600 transition hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-400"
                    >
                      <app-icon name="shield-check" [size]="13" /> {{ t('quotes.convert') }}
                    </button>
                  }
                </div>
              }
              @if (list.length === 0) {
                <div class="flex flex-1 items-center justify-center rounded-xl border border-dashed border-themed py-6 text-xs text-muted">
                  {{ t('quotes.dropHere') }}
                </div>
              }
            </div>
          </div>
        }
      </div>

      <!-- New quote modal -->
      <app-modal [open]="modalOpen()" [title]="t('quotes.newModalTitle')" size="md" (closed)="modalOpen.set(false)">
        <form [formGroup]="form" (ngSubmit)="submitNew()" class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <app-form-field name="leadName" [label]="t('quotes.fields.name')" [placeholder]="t('quote.namePlaceholder')" [control]="$any(form.get('leadName'))" [errorText]="t('quotes.errors.name')" />
            <app-form-field name="leadEmail" type="email" [label]="t('quotes.fields.email')" placeholder="lead@email.com" [control]="$any(form.get('leadEmail'))" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <app-form-field name="product" control-type="select" [label]="t('quotes.fields.product')" [control]="$any(form.get('product'))">
              @for (p of productTypes; track p) {
                <option [value]="p">{{ t('products.names.' + p) }}</option>
              }
            </app-form-field>
            <app-form-field name="stage" control-type="select" [label]="t('quotes.fields.stage')" [control]="$any(form.get('stage'))">
              @for (s of stages; track s.id) {
                <option [value]="s.id">{{ t('quotes.stages.' + s.id) }}</option>
              }
            </app-form-field>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <app-form-field name="insuredAmount" type="number" [min]="0" [label]="t('quotes.fields.insured')" [control]="$any(form.get('insuredAmount'))" [errorText]="t('quotes.errors.insured')" />
            <app-form-field name="estimatedPremium" type="number" [min]="0" [label]="t('quotes.fields.premium')" [control]="$any(form.get('estimatedPremium'))" [errorText]="t('quotes.errors.premium')" />
          </div>
          <button type="button" (click)="autoEstimate()" class="flex items-center gap-1.5 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400">
            <app-icon name="percent" [size]="13" /> {{ t('quotes.autoEstimate') }}
          </button>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" (click)="modalOpen.set(false)" class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">
              {{ t('common.cancel') }}
            </button>
            <button type="submit" class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
              {{ t('quotes.create') }}
            </button>
          </div>
        </form>
      </app-modal>

      <!-- Convert confirmation -->
      <app-modal [open]="convertId() !== null" [title]="t('quotes.convertTitle')" size="sm" [hasFooter]="true" (closed)="convertId.set(null)">
        @if (convertQuote(); as cq) {
          <p class="text-sm text-muted">
            {{ t('quotes.convertBody', { name: cq.leadName, product: t('products.names.' + cq.product), premium: formatCurrency(cq.estimatedPremium, lang()) }) }}
          </p>
        }
        <ng-container modalFooter>
          <button type="button" (click)="convertId.set(null)" class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">
            {{ t('common.cancel') }}
          </button>
          <button type="button" (click)="doConvert()" class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
            {{ t('quotes.convertConfirm') }}
          </button>
        </ng-container>
      </app-modal>
    </ng-container>
  `,
})
export class QuotesPageComponent {
  protected ins = inject(InsuranceService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private fb = inject(FormBuilder);

  protected formatCurrency = formatCurrency;
  protected readonly stages = QUOTE_STAGES;
  protected readonly productTypes = PRODUCT_TYPES;

  private langSig = signal(this.transloco.getActiveLang());
  protected lang = this.langSig.asReadonly();

  protected dragId = signal<number | null>(null);
  protected overStage = signal<QuoteStage | null>(null);
  protected modalOpen = signal(false);
  protected convertId = signal<number | null>(null);

  protected grouped = computed(() => quotesByStage(this.ins.quotes()));
  protected convertQuote = computed(() => this.ins.quotes().find((q) => q.id === this.convertId()) ?? null);

  protected form = this.fb.group({
    leadName: ['', Validators.required],
    leadEmail: [''],
    product: ['auto' as ProductType],
    estimatedPremium: [2400, [Validators.required, Validators.min(0)]],
    insuredAmount: [80000, [Validators.required, Validators.min(0)]],
    stage: ['nova' as QuoteStage],
  });

  constructor() {
    usePageTitle('quotes.title');
    this.transloco.langChanges$.subscribe((l) => this.langSig.set(l));
  }

  protected stageTotal(list: Quote[]) {
    return list.reduce((s, q) => s + q.estimatedPremium, 0);
  }

  handleDragStart(e: DragEvent, id: number) {
    this.dragId.set(id);
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(id));
    }
  }

  onDragOver(e: DragEvent, stage: QuoteStage) {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    if (this.overStage() !== stage) this.overStage.set(stage);
  }

  onDragLeave(e: DragEvent) {
    if (!(e.currentTarget as Node).contains(e.relatedTarget as Node)) this.overStage.set(null);
  }

  onDragEnd() {
    this.dragId.set(null);
    this.overStage.set(null);
  }

  handleDrop(stage: QuoteStage) {
    const id = this.dragId();
    if (id != null) {
      const quote = this.ins.quotes().find((q) => q.id === id);
      if (quote && quote.stage !== stage) {
        this.ins.moveQuoteStage(id, stage);
        this.ui.notifySuccess(this.transloco.translate('quotes.moved', { stage: this.transloco.translate('quotes.stages.' + stage) }));
      }
    }
    this.dragId.set(null);
    this.overStage.set(null);
  }

  autoEstimate() {
    const v = this.form.getRawValue();
    this.form.patchValue({
      estimatedPremium: estimatePremium({
        product: v.product as ProductType,
        age: 35,
        insuredAmount: Number(v.insuredAmount),
        tier: 'intermediario',
      }),
    });
  }

  submitNew() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.ins.createQuote({
      product: v.product as ProductType,
      clientId: null,
      leadName: v.leadName!,
      leadEmail: v.leadEmail!,
      estimatedPremium: Number(v.estimatedPremium),
      insuredAmount: Number(v.insuredAmount),
      stage: v.stage as QuoteStage,
      summary: `${this.transloco.translate('products.names.' + v.product)}`,
    });
    this.ui.notifySuccess(this.transloco.translate('quotes.createdToast'));
    this.form.reset({
      leadName: '',
      leadEmail: '',
      product: 'auto',
      estimatedPremium: 2400,
      insuredAmount: 80000,
      stage: 'nova',
    });
    this.modalOpen.set(false);
  }

  doConvert() {
    const id = this.convertId();
    if (id == null) return;
    const policy = this.ins.convertQuoteToPolicy(id);
    this.convertId.set(null);
    if (policy) this.ui.notifySuccess(this.transloco.translate('quotes.convertedToast', { number: policy.number }));
  }
}
