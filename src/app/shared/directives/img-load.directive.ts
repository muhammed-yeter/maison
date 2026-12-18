import { Directive, ElementRef, OnInit, inject } from '@angular/core';

@Directive({
  selector: 'img[imgLoad]',
  host: { '(load)': 'done()', '(error)': 'done()' },
})
export class ImgLoadDirective implements OnInit {
  private readonly img: HTMLImageElement = inject(ElementRef).nativeElement;

  ngOnInit(): void {
    if (!this.img.complete) this.img.classList.add('img-pending');
  }

  protected done(): void {
    if (!this.img.classList.contains('img-pending')) return;
    this.img.classList.remove('img-pending');
    this.img.classList.add('img-loaded');
  }
}
