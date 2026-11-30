import { Component, input, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { TarjetaRegalo } from '../../core/modelos';
import { IconoComponent } from '../icono/icono.component';

@Component({
  selector: 'app-codigos-regalo',
  imports: [CurrencyPipe, IconoComponent],
  template: `
    <ul class="codigos">
      @for (t of tarjetas(); track t.ultimos4 + $index) {
        <li [class.inactiva]="!t.activa">
          <app-icono nombre="regalo" [tamano]="22" />
          <div class="datos">
            @if (t.codigo) {
              <code>{{ t.codigo }}</code>
            } @else {
              <code>Termina en {{ t.ultimos4 }}</code>
            }
            <span class="pequeno texto-sec">
              @if (!t.activa) {
                Cancelada
              } @else {
                Saldo {{ t.saldo | currency: 'MXN' : 'symbol-narrow' }} de {{ t.monto | currency: 'MXN' : 'symbol-narrow' }}
              }
            </span>
          </div>
          @if (t.codigo && t.activa) {
            <button type="button" class="btn btn-secundario copiar" (click)="copiar(t.codigo!)" [attr.aria-label]="'Copiar código ' + t.codigo">
              {{ copiado() === t.codigo ? 'Copiado' : 'Copiar' }}
            </button>
          }
        </li>
      }
    </ul>
  `,
  styles: `
    .codigos { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
    li { display: flex; align-items: center; gap: 14px; padding: 14px 16px; border: 1px dashed var(--acento); background: var(--acento-suave); }
    li.inactiva { opacity: .55; border-color: var(--borde); background: var(--fondo-sutil); }
    .datos { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    code { font-family: var(--f-titulo); font-size: 16px; font-weight: 700; letter-spacing: .1em; overflow-wrap: anywhere; }
    .copiar { padding: 8px 14px; }
    @media print { .copiar { display: none; } }
  `
})
export class CodigosRegaloComponent {
  tarjetas = input.required<TarjetaRegalo[]>();
  readonly copiado = signal<string | null>(null);

  copiar(codigo: string): void {
    navigator.clipboard?.writeText(codigo).then(() => {
      this.copiado.set(codigo);
      setTimeout(() => this.copiado.set(null), 2000);
    });
  }
}
