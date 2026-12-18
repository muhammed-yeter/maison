import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { Address, ApiResponse } from '../../../core/models';
import { AddressService } from '../../../shared/services/address/address.service';
import { ToastService } from '../../../shared/services/toast.service';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { AddressCardComponent } from '../address-card/address-card.component';

@Component({
  selector: 'app-address-page',
  imports: [RevealDirective, RouterLink, LoadingComponent, IconComponent, AddressCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './address-page.component.html',
  styleUrls: ['./address-page.component.scss'],
})
export class AddressPageComponent {
  protected readonly book = inject(AddressService);
  private readonly toast = inject(ToastService);
  protected readonly busy = signal(false);

  constructor() {
    this.book.getAddresses(true).pipe(takeUntilDestroyed()).subscribe();
  }

  protected remove(id: number): void {
    this.run(this.book.deleteAddress(id), 'Address deleted.');
  }

  protected makeDefault(id: number): void {
    const label = this.book.byId(id)?.label ?? 'That address';
    this.run(this.book.setDefaultAddress(id), `${label} is now your default address.`);
  }

  private run(call: Observable<ApiResponse<Address[]>>, done: string): void {
    this.busy.set(true);
    call.subscribe(res => {
      this.busy.set(false);
      if (res.data) this.toast.show(done);
      else this.toast.error(res.message ?? 'That didn\'t work. Please try again.');
    });
  }
}
