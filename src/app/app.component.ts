import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { UiService } from './core/services/ui.service';
import { ToastStackComponent } from './components/ui/toast-stack.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastStackComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<router-outlet /><app-toast-stack />`,
})
export class AppComponent {
  // UiService applies the persisted theme on construction.
  private ui = inject(UiService);

  constructor() {
    document.title = 'Seguros — Apólices & Sinistros';
  }
}
