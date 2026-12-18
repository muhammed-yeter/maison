import { Directive, input } from '@angular/core';

@Directive({
  selector: 'img[fitToBox]',
  host: {
    '[style.object-fit]': "fitToBox() ? 'contain' : null",
    '[style.object-position]': "fitToBox() ? 'center' : null",
  },
})
export class FitToBoxDirective {
  readonly fitToBox = input<boolean | null | undefined>(false);
}
