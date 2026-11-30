import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { IconoComponent } from '../../shared/icono/icono.component';
import { LogoComponent } from '../../shared/logo/logo.component';
import { SesionService } from '../../servicios/sesion.service';
import { ROLES, iniciales } from '../../core/modelos';
import { Validar } from '../../core/validadores';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconoComponent, LogoComponent, ReactiveFormsModule],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.css'
})
export class AdminLayoutComponent {
  protected readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  menuAbierto = signal(false);
  readonly busqueda = new FormControl('', { nonNullable: true, validators: [Validar.busqueda(60)] });
  readonly iniciales = computed(() => iniciales(this.sesion.nombreCompleto()));
  readonly rol = computed(() => ROLES.find((r) => r.nombre === this.sesion.usuario()?.rol)?.texto ?? '');

  readonly enlaces = [
    { texto: 'Dashboard', ruta: '/admin/dashboard', icono: 'tablero' },
    { texto: 'Productos', ruta: '/admin/productos', icono: 'caja' },
    { texto: 'Categorías', ruta: '/admin/categorias', icono: 'etiqueta' },
    { texto: 'Proveedores', ruta: '/admin/proveedores', icono: 'camion' },
    { texto: 'Pedidos', ruta: '/admin/pedidos', icono: 'recibo' },
    { texto: 'Pagos', ruta: '/admin/pagos', icono: 'tarjeta' },
    { texto: 'Usuarios', ruta: '/admin/usuarios', icono: 'usuarios' },
    { texto: 'Reseñas', ruta: '/admin/resenas', icono: 'chat' }
  ];

  buscar(): void {
    const q = this.busqueda.value.trim();
    if (!q || this.busqueda.invalid) return;
    this.router.navigate(['/admin/productos'], { queryParams: { q } });
  }

  cerrarSesion(): void {
    this.sesion.cerrar().subscribe(() => this.router.navigate(['/cuenta/iniciar-sesion']));
  }
}
