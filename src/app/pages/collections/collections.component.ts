import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CatalogService } from '../../shared/services/catalog/catalog.service';
import { RouterLink } from '@angular/router';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { FitToBoxDirective } from '../../shared/directives/fit-to-box.directive';

@Component({
  selector: 'app-collections',
  imports: [RevealDirective, RouterLink, FitToBoxDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './collections.component.html',
  styleUrls: ['./collections.component.scss'],
})
export class CollectionsComponent {
  protected readonly collections = inject(CatalogService).collections;
}
