import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FavoritosService } from '../../../servicios/favoritos.service';
import { Recurso } from '../../../core/errores';
import { TarjetaProductoComponent } from '../../../shared/tarjeta-producto/tarjeta-producto.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { EstadoVacioComponent } from '../../../shared/estado-vacio/estado-vacio.component';

@Component({
  selector: 'app-favoritos',
  imports: [RouterLink, TarjetaProductoComponent, CargandoComponent, ErrorCargaComponent, EstadoVacioComponent],
  template: `
    <header class="cabecera-pagina">
      <div>
        <h1 class="titulo-1">Mis favoritos</h1>
        @if (lista.estado() === 'listo') { <p class="texto-sec">{{ productos().length }} productos guardados</p> }
      </div>
    </header>
    @switch (lista.estado()) {
      @case ('cargando') { <app-cargando texto="Cargando tus favoritos…" /> }
      @case ('error') { <app-error-carga [error]="lista.error()" (reintentar)="lista.cargar()" /> }
      @default {
        @if (productos().length === 0) {
          <app-estado-vacio icono="corazon" titulo="Aún no tienes favoritos" texto="Toca el corazón en un producto para guardarlo.">
            <a routerLink="/ofertas" class="btn btn-secundario">Ver ofertas</a>
          </app-estado-vacio>
        } @else {
          <ul class="rejilla">
            @for (p of productos(); track p.sku) {
              <li><app-tarjeta-producto [producto]="p" /></li>
            }
          </ul>
        }
      }
    }
  `,
  styles: [`
    .rejilla { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
    @media (max-width: 1000px) { .rejilla { grid-template-columns: repeat(2, 1fr); gap: 16px; } }
  `]
})
export default class Favoritos {
  private readonly favoritos = inject(FavoritosService);
  readonly lista = new Recurso(() => this.favoritos.listar());
  readonly productos = computed(() => (this.lista.datos() ?? []).filter((p) => this.favoritos.skus().has(p.sku)));

  constructor() {
    this.lista.cargar();
  }
}
