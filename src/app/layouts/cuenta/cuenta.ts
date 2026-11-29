import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { IconoComponent } from '../../shared/icono/icono.component';
import { SesionService } from '../../servicios/sesion.service';
import { iniciales } from '../../core/modelos';

@Component({
  selector: 'app-cuenta',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconoComponent],
  templateUrl: './cuenta.html',
  styleUrl: './cuenta.css',
})
export default class Cuenta {
  protected readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  readonly iniciales = computed(() => iniciales(this.sesion.nombreCompleto()));

  readonly enlaces = [
    { texto: 'Mis pedidos', ruta: '/cuenta/pedidos', icono: 'recibo' },
    { texto: 'Mis direcciones', ruta: '/cuenta/direcciones', icono: 'ubicacion' },
    { texto: 'Favoritos', ruta: '/cuenta/favoritos', icono: 'corazon' },
    { texto: 'Mis reseñas', ruta: '/cuenta/resenas', icono: 'estrella' },
    { texto: 'Datos de la cuenta', ruta: '/cuenta/datos', icono: 'usuario' }
  ];

  cerrarSesion(): void {
    this.sesion.cerrar().subscribe(() => this.router.navigate(['/']));
  }
}
