import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Address } from '../../../core/models';

@Component({
  selector: 'app-address-card',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './address-card.component.html',
  styleUrls: ['./address-card.component.scss'],
})
export class AddressCardComponent {
  readonly address = input.required<Address>();
  readonly busy = input(false);
  readonly remove = output<number>();
  readonly makeDefault = output<number>();
  protected readonly confirming = signal(false);
}
