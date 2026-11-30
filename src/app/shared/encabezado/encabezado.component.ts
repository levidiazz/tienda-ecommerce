import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { catchError, filter, map, of } from 'rxjs';
import { IconoComponent } from '../icono/icono.component';
import { LogoComponent } from '../logo/logo.component';
import { CatalogoService } from '../../servicios/catalogo.service';
import { CarritoService } from '../../servicios/carrito.service';
import { SesionService } from '../../servicios/sesion.service';
import { Validar } from '../../core/validadores';
import { Categoria } from '../../core/modelos';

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

  menuAbierto = signal(false);
  readonly busqueda = new FormControl('', { nonNullable: true, validators: [Validar.busqueda(60)] });
  readonly errorBusqueda = signal<string | null>(null);

  readonly opcionesActivo = { paths: 'exact', queryParams: 'exact', matrixParams: 'ignored', fragment: 'ignored' } as const;

  private readonly catalogo = inject(CatalogoService);
  private readonly categorias = signal<Categoria[]>(this.catalogo.categoriasGuardadas() ?? []);
  private readonly ruta = toSignal(this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd), map((e) => e.urlAfterRedirects)), { initialValue: this.router.url });
  /** En cuenta, checkout y pago el menú no necesita pedir las categorías al servidor. */
  private readonly esTienda = computed(() => !/^\/(cuenta|checkout|pago)(\/|$|\?)/.test(this.ruta()));

  readonly enlaces = computed<EnlaceMenu[]>(() => [
    { texto: 'Inicio', ruta: '/' },
    { texto: 'Tienda', ruta: '/catalogo', insignia: 'Nuevo', tono: 'info' },
    ...this.categorias().slice(0, 4).map((c) => ({ texto: c.nombre, ruta: '/catalogo', parametros: { categoria: c.idCategoria! } })),
    { texto: 'Ofertas', ruta: '/ofertas', insignia: 'Sale', tono: 'acento' }
  ]);

  constructor() {
    this.sesion.verificar().subscribe();
    effect(() => {
      if (this.esTienda() && untracked(this.categorias).length === 0) {
        untracked(() => this.catalogo.categorias().pipe(catchError(() => of([]))).subscribe((lista) => this.categorias.set(lista)));
      }
    });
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
      this.errorBusqueda.set('Solo letras, números, espacios, puntos y guiones (máximo 60)');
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
