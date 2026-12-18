import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { MAX_QTY } from '../../services/basket/basket.service';

@Component({
  selector: 'app-qty-stepper',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './qty-stepper.component.html',
  styleUrls: ['./qty-stepper.component.scss'],
})
export class QtyStepperComponent {
  readonly value = input.required<number>();
  readonly label = input('this item');
  readonly changed = output<number>();
  protected readonly max = MAX_QTY;
}
