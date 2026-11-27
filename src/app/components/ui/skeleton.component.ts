import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div [class]="classes" [style.width]="styleWidth" [style.height]="styleHeight"></div>`,
})
export class SkeletonComponent {
  @Input() variant: 'line' | 'circle' | 'rect' = 'line';
  @Input() width?: string | number;
  @Input() height?: string | number;
  @Input() class = '';

  get classes() {
    const base = 'animate-pulse bg-gray-200 dark:bg-gray-700';
    const shape = this.variant === 'circle' ? 'rounded-full' : this.variant === 'rect' ? 'rounded-xl' : 'rounded-md';
    const defaults =
      this.variant === 'circle' ? 'h-10 w-10' : this.variant === 'rect' ? 'h-24 w-full' : 'h-3.5 w-full';
    const hasDims = this.width != null || this.height != null;
    return `${base} ${shape} ${hasDims ? '' : defaults} ${this.class}`;
  }

  get styleWidth() {
    if (this.width == null) return null;
    return typeof this.width === 'number' ? `${this.width}px` : this.width;
  }
  get styleHeight() {
    if (this.height == null) return null;
    return typeof this.height === 'number' ? `${this.height}px` : this.height;
  }
}
