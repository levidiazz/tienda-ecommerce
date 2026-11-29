import { Component, computed, inject, signal } from '@angular/core';
import { CatalogoService } from '../../../servicios/catalogo.service';
import { Producto } from '../../../core/modelos';
import { Recurso } from '../../../core/errores';
import { TarjetaProductoComponent } from '../../../shared/tarjeta-producto/tarjeta-producto.component';
import { MigasComponent } from '../../../shared/migas/migas.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { EstadoVacioComponent } from '../../../shared/estado-vacio/estado-vacio.component';

type Orden = 'descuento' | 'menor' | 'mayor';

function descuento(p: Producto): number {
  return p.precioOferta ? 1 - p.precioOferta / p.precio : 0;
}

@Component({
  selector: 'app-ofertas',
  imports: [TarjetaProductoComponent, MigasComponent, ErrorCargaComponent, CargandoComponent, EstadoVacioComponent],
  templateUrl: './ofertas.component.html',
  styleUrl: './ofertas.component.css'
})
export class OfertasComponent {
  private readonly catalogo = inject(CatalogoService);
  readonly migas = [{ texto: 'Inicio', ruta: '/' }, { texto: 'Ofertas' }];
  readonly productos = new Recurso(() => this.catalogo.productos({ ofertas: true }));
  readonly categoria = signal('');
  readonly orden = signal<Orden>('descuento');

  readonly filtros = computed(() => {
    const lista = this.productos.datos() ?? [];
    const conteo = new Map<string, number>();
    for (const p of lista) {
      for (const c of p.categorias ?? []) conteo.set(c, (conteo.get(c) ?? 0) + 1);
    }
    return [{ valor: '', texto: `Todas (${lista.length})` }, ...[...conteo].map(([c, n]) => ({ valor: c, texto: `${c} (${n})` }))];
  });

  readonly visibles = computed(() => {
    const cat = this.categoria();
    const lista = (this.productos.datos() ?? []).filter((p) => !cat || p.categorias?.includes(cat));
    const orden = this.orden();
    return [...lista].sort((a, b) =>
      orden === 'descuento' ? descuento(b) - descuento(a) : orden === 'menor' ? a.precioOferta! - b.precioOferta! : b.precioOferta! - a.precioOferta!
    );
  });

  constructor() {
    this.productos.cargar();
  }

  ordenar(valor: string): void {
    if (valor === 'descuento' || valor === 'menor' || valor === 'mayor') this.orden.set(valor);
  }
}
