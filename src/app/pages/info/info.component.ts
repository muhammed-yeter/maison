import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentService } from '../../core/services/content.service';
import { FOOTER_NAV } from '../../core/data/site';
import { RevealDirective } from '../../shared/directives/reveal.directive';

@Component({
  selector: 'app-info',
  imports: [RevealDirective, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './info.component.html',
  styleUrls: ['./info.component.scss'],
})
export class InfoComponent {
  readonly pageKey = input.required<string>();
  private readonly content = inject(ContentService);
  protected readonly page = computed(() => this.content.page(this.pageKey()));
  protected readonly links = FOOTER_NAV[1].links.filter(l => l.path !== '/contact' && l.path !== '/size-guide');
}
