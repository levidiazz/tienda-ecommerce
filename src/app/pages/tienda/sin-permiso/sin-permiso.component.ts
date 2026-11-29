import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-sin-permiso',
  imports: [RouterLink],
  template: `
    <section class="contenedor pagina error-403" aria-labelledby="titulo-403">
      <p class="codigo" aria-hidden="true">403</p>
      <h1 id="titulo-403" class="titulo-1">No tienes permiso para ver esta página</h1>
      <p class="texto-sec">Esta sección es solo para el personal de la tienda. Si crees que es un error, inicia sesión con otra cuenta.</p>
      <div class="botones">
        <a routerLink="/" class="btn btn-primario">Ir al inicio</a>
        <a routerLink="/cuenta/iniciar-sesion" class="btn btn-secundario">Cambiar de cuenta</a>
      </div>
    </section>
  `,
  styles: [`
    .error-403 { display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center; padding-top: 80px; padding-bottom: 96px; }
    .codigo { font-family: var(--f-titulo); font-size: 96px; font-weight: 700; letter-spacing: .06em; line-height: 1; }
    .botones { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
  `]
})
export class SinPermisoComponent {}
