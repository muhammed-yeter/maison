import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-size-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './size-table.component.html',
  styleUrls: ['./size-table.component.scss'],
})
export class SizeTableComponent {
  readonly table = input.required<{ headers: string[]; rows: string[][] }>();
  readonly caption = input('Size chart');
}
