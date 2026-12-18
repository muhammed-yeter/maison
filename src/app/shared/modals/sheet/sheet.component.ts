import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, output, viewChild } from '@angular/core';
import { IconComponent } from '../../components/icon/icon.component';

@Component({
  selector: 'app-sheet',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sheet.component.html',
  styleUrls: ['./sheet.component.scss'],
})
export class SheetComponent {
  readonly open = input(false);
  readonly label = input.required<string>();
  readonly side = input<'right' | 'left' | 'top'>('right');
  readonly closed = output<void>();

  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  private opener: HTMLElement | null = null;

  constructor() {
    afterRenderEffect(() => {
      const el = this.dlg().nativeElement;
      if (this.open() && !el.open) {
        this.opener = document.activeElement as HTMLElement | null;
        el.showModal();
        document.body.classList.add('is-locked');
      } else if (!this.open() && el.open) {
        el.close();
        document.body.classList.remove('is-locked');
        this.opener?.focus?.();
        this.opener = null;
      }
    });
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dlg().nativeElement) this.closed.emit();
  }
}
