import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ErrorApi } from '../../core/errores';
import { IconoComponent } from '../icono/icono.component';
import { NoEncontradaComponent } from '../../pages/tienda/no-encontrada/no-encontrada.component';
import { SinPermisoComponent } from '../../pages/tienda/sin-permiso/sin-permiso.component';

@Component({
  selector: 'app-error-carga',
  imports: [RouterLink, IconoComponent, NoEncontradaComponent, SinPermisoComponent],
  template: `
    @switch (error()?.estado) {
      @case (404) { <app-no-encontrada /> }
      @case (403) { <app-sin-permiso /> }
      @case (401) {
        <div class="aviso aviso-suave" role="alert">
          <app-icono nombre="candado" [tamano]="18" />
          <span>Tu sesión terminó. <a routerLink="/cuenta/iniciar-sesion">Inicia sesión</a> para continuar.</span>
        </div>
      }
      @default {
        <div class="aviso aviso-error error-carga" role="alert">
          <app-icono nombre="x-circulo" [tamano]="18" />
          <span>{{ error()?.mensaje }}</span>
          <button type="button" class="btn btn-secundario" (click)="reintentar.emit()"><app-icono nombre="recargar" [tamano]="16" /> Reintentar</button>
        </div>
      }
    }
  `,
  styles: [`
    .error-carga { align-items: center; flex-wrap: wrap; margin: 24px 0; }
    .error-carga span { flex: 1; min-width: 200px; }
  `]
})
export class ErrorCargaComponent {
  error = input<ErrorApi | null>(null);
  reintentar = output<void>();
}
