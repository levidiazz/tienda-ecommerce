import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { EstadoAppService } from './core/estado-app.service';
import { ModalComponent } from './shared/modal/modal.component';
import { IconoComponent } from './shared/icono/icono.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ModalComponent, IconoComponent],
  template: `
    <router-outlet />

    @if (app.servidorDespertando()) {
      <p class="aviso aviso-info flotante arriba" role="status">
        <span class="spinner spinner--chico" aria-hidden="true"></span>
        El servidor se está despertando, puede tardar hasta un minuto la primera vez…
      </p>
    }

    @if (app.aviso(); as aviso) {
      <p class="aviso flotante abajo" [class.aviso-exito]="aviso.tipo === 'exito'" [class.aviso-error]="aviso.tipo === 'error'" [class.aviso-info]="aviso.tipo === 'info'" role="status">
        <app-icono [nombre]="aviso.tipo === 'error' ? 'x-circulo' : aviso.tipo === 'exito' ? 'check-circulo' : 'info'" [tamano]="18" />
        {{ aviso.texto }}
      </p>
    }

    @if (app.sesionExpirada()) {
      <app-modal titulo="Tu sesión expiró" subtitulo="Por seguridad cerramos tu sesión" [ancho]="440" (cerrar)="app.sesionExpirada.set(false)">
        <p class="texto-sec">Vuelve a iniciar sesión para continuar. Tu carrito se conserva.</p>
        <div class="modal__acciones">
          <button type="button" class="btn btn-primario" (click)="iniciarSesion()">Iniciar sesión</button>
        </div>
      </app-modal>
    }
  `,
  styles: [`
    .flotante { position: fixed; left: 50%; transform: translateX(-50%); z-index: 150; box-shadow: var(--sombra); max-width: calc(100vw - 32px); align-items: center; }
    .arriba { top: 12px; }
    .abajo { bottom: 20px; }
  `]
})
export class AppComponent {
  protected readonly app = inject(EstadoAppService);
  private readonly router = inject(Router);

  iniciarSesion(): void {
    const volver = this.router.url;
    this.app.sesionExpirada.set(false);
    this.router.navigate(['/cuenta/iniciar-sesion'], { queryParams: { volver } });
  }
}
