import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SizeTableComponent } from '../../shared/components/size-table/size-table.component';
import { ContentService } from '../../core/services/content.service';
import { RevealDirective } from '../../shared/directives/reveal.directive';

@Component({
  selector: 'app-size-guide',
  imports: [RevealDirective, SizeTableComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './size-guide.component.html',
  styleUrls: ['./size-guide.component.scss'],
})
export class SizeGuideComponent {
  private readonly content = inject(ContentService);
  protected readonly page = computed(() => this.content.page('size-guide'));
  protected readonly tables = this.content.sizeTables;
}
