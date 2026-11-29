import { Component, input } from '@angular/core';

@Component({
  selector: 'app-cargando',
  template: `
    <div class="cargando" role="status" aria-live="polite">
      <span class="spinner" aria-hidden="true"></span>
      <p class="texto-sec pequeno">{{ texto() }}</p>
    </div>
  `,
  styles: [`
    .cargando { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 64px 16px; text-align: center; }
  `]
})
export class CargandoComponent {
  texto = input<string>('Cargando…');
}
