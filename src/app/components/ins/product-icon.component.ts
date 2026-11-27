import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';
import { getProduct } from '@app/data/products';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { ProductType } from '@app/data/types';

/** Square colored icon badge for an insurance product (used in rows/cards). */
@Component({
  selector: 'app-product-icon',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      class="flex items-center justify-center rounded-lg text-white"
      [style.background-color]="p().color"
      [style.width.px]="box"
      [style.height.px]="box"
    >
      <app-icon [name]="p().icon" [size]="size" />
    </span>
  `,
})
export class ProductIconComponent {
  @Input({ required: true }) set product(v: ProductType) {
    this._product.set(v);
  }
  private _product = signal<ProductType>('auto');
  @Input() size = 16;
  @Input() box = 32;

  readonly p = computed(() => getProduct(this._product()));
}
