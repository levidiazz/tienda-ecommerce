import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { catchError, of } from 'rxjs';
import { IconoComponent } from '../icono/icono.component';
import { LogoComponent } from '../logo/logo.component';
import { CatalogoService } from '../../servicios/catalogo.service';
import { CarritoService } from '../../servicios/carrito.service';
import { SesionService } from '../../servicios/sesion.service';
import { FavoritosService } from '../../servicios/favoritos.service';
import { Validar } from '../../core/validadores';

interface EnlaceMenu {
  texto: string;
  ruta: string;
  parametros?: Record<string, string | number>;
  insignia?: string;
  tono?: string;
}

@Component({
  selector: 'app-encabezado',
  imports: [RouterLink, RouterLinkActive, IconoComponent, LogoComponent, ReactiveFormsModule],
  templateUrl: './encabezado.component.html',
  styleUrl: './encabezado.component.css'
})
export class EncabezadoComponent {
  private readonly router = inject(Router);
  protected readonly carrito = inject(CarritoService);
  protected readonly sesion = inject(SesionService);
  private readonly favoritos = inject(FavoritosService);

  menuAbierto = signal(false);
  readonly busqueda = new FormControl('', { nonNullable: true, validators: [Validar.texto(1, 60)] });
  readonly errorBusqueda = signal<string | null>(null);

  readonly opcionesActivo = { paths: 'exact', queryParams: 'exact', matrixParams: 'ignored', fragment: 'ignored' } as const;

  private readonly categorias = toSignal(inject(CatalogoService).categorias().pipe(catchError(() => of([]))), { initialValue: [] });

  readonly enlaces = computed<EnlaceMenu[]>(() => [
    { texto: 'Inicio', ruta: '/' },
    { texto: 'Tienda', ruta: '/catalogo', insignia: 'Nuevo', tono: 'info' },
    ...this.categorias().slice(0, 4).map((c) => ({ texto: c.nombre, ruta: '/catalogo', parametros: { categoria: c.idCategoria! } })),
    { texto: 'Ofertas', ruta: '/ofertas', insignia: 'Sale', tono: 'acento' }
  ]);

  constructor() {
    this.sesion.verificar().subscribe();
    void this.favoritos;
  }

  alternarMenu(): void {
    this.menuAbierto.update((abierto) => !abierto);
  }

  cerrarMenu(): void {
    this.menuAbierto.set(false);
  }

  buscar(): void {
    const q = this.busqueda.value.trim();
    if (!q) {
      this.errorBusqueda.set('Escribe qué quieres buscar');
      return;
    }
    if (this.busqueda.invalid) {
      this.errorBusqueda.set('Máximo 60 caracteres y sin los símbolos < >');
      return;
    }
    this.errorBusqueda.set(null);
    this.router.navigate(['/catalogo'], { queryParams: { q } });
  }

  cerrarSesion(): void {
    this.sesion.cerrar().subscribe(() => this.router.navigate(['/']));
    this.cerrarMenu();
  }
}
