import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { UiService } from '@app/core/services/ui.service';
import { FormFieldComponent } from '@app/components/ui/form-field.component';
import { IconComponent } from '@app/components/ui/icon-base.component';

const CHANNELS = [
  { icon: 'phone-call', key: 'phone', value: '0800 123 4567' },
  { icon: 'mail', key: 'email', value: 'contato@segurosbrasil.com.br' },
  { icon: 'map-pin', key: 'address', value: 'Av. Paulista, 1000 — São Paulo, SP' },
];

@Component({
  selector: 'app-contact-page',
  standalone: true,
  imports: [ReactiveFormsModule, TranslocoModule, FormFieldComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8" *transloco="let t">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-4xl font-bold text-heading">{{ t('contact.title') }}</h1>
        <p class="mt-4 text-lg text-muted">{{ t('contact.subtitle') }}</p>
      </div>

      <div class="mt-12 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <div class="space-y-4">
          @for (c of channels; track c.key) {
            <div class="surface-card flex items-start gap-4 rounded-2xl border p-5 shadow-theme-sm">
              <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                <app-icon [name]="c.icon" [size]="20" />
              </span>
              <div>
                <p class="text-sm font-semibold text-heading">{{ t('contact.channels.' + c.key) }}</p>
                <p class="mt-0.5 text-sm text-muted">{{ c.value }}</p>
              </div>
            </div>
          }
        </div>

        <div class="surface-card rounded-2xl border p-6 shadow-theme-sm">
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5">
            <div class="grid gap-5 sm:grid-cols-2">
              <app-form-field
                name="name"
                [label]="t('contact.name')"
                [placeholder]="t('quote.namePlaceholder')"
                [control]="$any(form.get('name'))"
                [errorText]="t('contact.errors.name')"
              />
              <app-form-field
                name="email"
                type="email"
                [label]="t('contact.email')"
                placeholder="seu@email.com"
                [control]="$any(form.get('email'))"
                [errorText]="t('contact.errors.email')"
              />
            </div>
            <app-form-field
              name="subject"
              control-type="select"
              [label]="t('contact.subject')"
              [control]="$any(form.get('subject'))"
            >
              <option value="cotacao">{{ t('contact.subjects.quote') }}</option>
              <option value="sinistro">{{ t('contact.subjects.claim') }}</option>
              <option value="suporte">{{ t('contact.subjects.support') }}</option>
              <option value="outro">{{ t('contact.subjects.other') }}</option>
            </app-form-field>
            <app-form-field
              name="message"
              control-type="textarea"
              [rows]="5"
              [label]="t('contact.message')"
              [placeholder]="t('contact.messagePlaceholder')"
              [control]="$any(form.get('message'))"
              [errorText]="t('contact.errors.message')"
            />
            <button
              type="submit"
              class="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-500 text-sm font-semibold text-white transition hover:bg-brand-600"
            >
              <app-icon name="send" [size]="16" /> {{ t('contact.send') }}
            </button>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class ContactPageComponent {
  private fb = inject(FormBuilder);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  protected readonly channels = CHANNELS;

  protected form = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    subject: ['cotacao'],
    message: ['', [Validators.required, Validators.minLength(10)]],
  });

  constructor() {
    usePageTitle('nav.contact');
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.ui.notifySuccess(this.transloco.translate('contact.sentToast'));
    this.form.reset({ name: '', email: '', subject: 'cotacao', message: '' });
  }
}
