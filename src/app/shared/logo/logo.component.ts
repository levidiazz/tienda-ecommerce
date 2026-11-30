import { Component, input } from '@angular/core';

@Component({
  selector: 'app-logo',
  template: `
    <svg class="marca" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M14 13v-3a6 6 0 0 1 12 0v3" fill="none" stroke="currentColor" stroke-width="2.6" />
      <path d="M6 13h28l-1.5 24h-25z" fill="currentColor" />
      <path d="M9.5 28.5h4v-4h4v4h4v-4h4v4h4v-4h1" fill="none" stroke="#c59b6d" stroke-width="2.2" />
    </svg>
    <span class="textos" aria-hidden="true">
      <span class="nombre">TIANGUIS</span>
      @if (lema()) {
        <span class="lema">{{ lema() }}</span>
      }
    </span>
    <span class="sr-only">Tianguis</span>
  `,
  styles: `
    :host { display: inline-flex; align-items: center; gap: 10px; color: inherit; line-height: 1; }
    .marca { width: 34px; height: 34px; flex-shrink: 0; }
    .textos { display: flex; flex-direction: column; }
    .nombre { font-family: var(--f-titulo); font-weight: 700; font-size: 18px; letter-spacing: .22em; }
    .lema { margin-top: 5px; font-family: var(--f-titulo); font-weight: 500; font-size: 8px; letter-spacing: .38em; text-transform: uppercase; opacity: .6; }
  `
})
export class LogoComponent {
  lema = input<string>('Tienda en línea');
}
