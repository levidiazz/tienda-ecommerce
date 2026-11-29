import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { CatalogoService, FiltroProductos } from '../../../servicios/catalogo.service';
import { Miga, precioFinal } from '../../../core/modelos';
import { Recurso } from '../../../core/errores';
import { Validar } from '../../../core/validadores';
import { TarjetaProductoComponent } from '../../../shared/tarjeta-producto/tarjeta-producto.component';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { MigasComponent } from '../../../shared/migas/migas.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { EstadoVacioComponent } from '../../../shared/estado-vacio/estado-vacio.component';
import { CampoDirective, ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';

const POR_PAGINA = 9;
const ORDENES = ['precio_asc', 'precio_desc', 'recientes', 'calificacion', 'nombre'];

@Component({
  selector: 'app-catalogo',
  imports: [RouterLink, ReactiveFormsModule, TarjetaProductoComponent, IconoComponent, MigasComponent, ErrorCargaComponent, EstadoVacioComponent, ErrorCampoComponent, CampoDirective],
  templateUrl: './catalogo.component.html',
  styleUrl: './catalogo.component.css'
})
export class CatalogoComponent {
  private readonly catalogo = inject(CatalogoService);
  private readonly router = inject(Router);

  categoria = input<string>();
  subcategoria = input<string>();
  q = input<string>();
  ofertas = input<string>();
  orden = input<string>();

  filtrosAbiertos = signal(false);
  pagina = signal(1);
  readonly minimo = signal<number | null>(null);
  readonly maximo = signal<number | null>(null);
  readonly soloDisponibles = signal(false);

  readonly categorias = toSignal(this.catalogo.categorias().pipe(catchError(() => of([]))), { initialValue: [] });

  readonly formulario = inject(FormBuilder).nonNullable.group({
    categoria: [''],
    subcategoria: [''],
    min: ['', [Validar.dinero(0, 99999999)]],
    max: ['', [Validar.dinero(0, 99999999)]],
    ofertas: [false],
    disponibles: [false]
  }, { validators: [Validar.rango('min', 'max', 'El precio mínimo no puede ser mayor que el máximo')] });

  private readonly filtro = computed<FiltroProductos>(() => ({
    categoria: this.categoria() as unknown as number,
    subcategoria: this.subcategoria() as unknown as number,
    q: this.q(),
    ofertas: this.ofertas() === 'true' ? true : undefined,
    orden: this.orden() as FiltroProductos['orden']
  }));

  readonly productos = new Recurso(() => this.catalogo.productos(this.filtro()));

  categoriaActual = computed(() => this.categorias().find((c) => String(c.idCategoria) === this.categoria()));

  filtrados = computed(() => {
    const min = this.minimo();
    const max = this.maximo();
    return (this.productos.datos() ?? []).filter((p) => {
      const precio = precioFinal(p);
      if (min !== null && precio < min) return false;
      if (max !== null && precio > max) return false;
      if (this.soloDisponibles() && (p.stockTotal ?? 0) <= 0) return false;
      return true;
    });
  });

  totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtrados().length / POR_PAGINA)));
  paginas = computed(() => Array.from({ length: this.totalPaginas() }, (_, i) => i + 1));
  visibles = computed(() => this.filtrados().slice((this.pagina() - 1) * POR_PAGINA, this.pagina() * POR_PAGINA));

  titulo = computed(() => {
    if (this.q()) return `Resultados para “${this.q()}”`;
    if (this.ofertas() === 'true') return 'Productos en oferta';
    return this.categoriaActual()?.nombre ?? 'Todos los productos';
  });

  migas = computed<Miga[]>(() => {
    const actual = this.categoriaActual();
    return actual
      ? [{ texto: 'Inicio', ruta: '/' }, { texto: 'Tienda', ruta: '/catalogo' }, { texto: actual.nombre }]
      : [{ texto: 'Inicio', ruta: '/' }, { texto: 'Tienda' }];
  });

  readonly ordenes = [
    { valor: '', texto: 'Relevancia' },
    { valor: 'precio_asc', texto: 'Menor precio' },
    { valor: 'precio_desc', texto: 'Mayor precio' },
    { valor: 'calificacion', texto: 'Mejor calificados' },
    { valor: 'recientes', texto: 'Más recientes' },
    { valor: 'nombre', texto: 'Nombre (A-Z)' }
  ];

  constructor() {
    effect(() => {
      this.filtro();
      untracked(() => {
        this.pagina.set(1);
        this.formulario.patchValue({ categoria: this.categoria() ?? '', subcategoria: this.subcategoria() ?? '', ofertas: this.ofertas() === 'true' });
        this.productos.cargar();
      });
    });
  }

  subcategoriasDe(idCategoria: string): { idSubcategoria?: number; nombre: string }[] {
    return this.categorias().find((c) => String(c.idCategoria) === idCategoria)?.subcategorias ?? [];
  }

  elegirCategoria(id: string): void {
    this.formulario.patchValue({ categoria: id, subcategoria: '' });
  }

  aplicar(): void {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) return;
    const v = this.formulario.getRawValue();
    this.minimo.set(v.min === '' ? null : Number(v.min));
    this.maximo.set(v.max === '' ? null : Number(v.max));
    this.soloDisponibles.set(v.disponibles);
    this.filtrosAbiertos.set(false);
    this.pagina.set(1);
    this.router.navigate(['/catalogo'], {
      queryParams: { categoria: v.categoria || null, subcategoria: v.subcategoria || null, ofertas: v.ofertas ? 'true' : null, q: this.q() || null, orden: this.orden() || null }
    });
  }

  limpiar(): void {
    this.formulario.reset();
    this.minimo.set(null);
    this.maximo.set(null);
    this.soloDisponibles.set(false);
    this.filtrosAbiertos.set(false);
    this.router.navigate(['/catalogo']);
  }

  ordenar(valor: string): void {
    this.router.navigate([], { queryParams: { orden: ORDENES.includes(valor) ? valor : null }, queryParamsHandling: 'merge' });
  }

  irA(pagina: number): void {
    if (pagina >= 1 && pagina <= this.totalPaginas()) {
      this.pagina.set(pagina);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
}
