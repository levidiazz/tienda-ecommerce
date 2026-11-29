import { Component, Directive, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { primerError } from '../../core/validadores';

@Component({
  selector: 'app-error-campo',
  template: `
    @if (visible()) {
      <span class="error" role="alert" [id]="id()">{{ mensaje() }}</span>
    }
  `
})
export class ErrorCampoComponent {
  control = input.required<AbstractControl | null>();
  id = input<string>('');

  visible(): boolean {
    const c = this.control();
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  mensaje(): string | null {
    return primerError(this.control());
  }
}

@Directive({
  selector: '[appCampo]',
  host: { '[class.invalido]': 'invalido()' }
})
export class CampoDirective {
  appCampo = input.required<AbstractControl | null>();

  invalido(): boolean {
    const c = this.appCampo();
    return !!c && c.invalid && (c.touched || c.dirty);
  }
}
