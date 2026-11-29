import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { CatalogoService } from '../../../servicios/catalogo.service';
import { Recurso } from '../../../core/errores';
import { TarjetaProductoComponent } from '../../../shared/tarjeta-producto/tarjeta-producto.component';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';

const IMAGENES: Record<string, string> = {
  'Ropa': 'img/playera-bordada.jpg',
  'Electrónica': 'img/audifonos.jpg',
  'Calzado': 'img/tenis.jpg',
  'Hogar': 'img/lampara.jpg',
  'Alimentos y bebidas': 'img/cafe.jpg',
  'Deportes': 'img/balon.jpg',
  'Belleza y cuidado personal': 'img/crema.jpg',
  'Artesanías': 'img/alebrije-jaguar.jpg',
  'Tarjetas de regalo': 'img/tarjeta-regalo.jpg'
};

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, TarjetaProductoComponent, IconoComponent, ErrorCargaComponent],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.css'
})
export class InicioComponent {
  private readonly catalogo = inject(CatalogoService);

  readonly destacados = new Recurso(() => this.catalogo.productos({ orden: 'calificacion' }));
  private readonly categorias = toSignal(this.catalogo.categorias().pipe(catchError(() => of([]))), { initialValue: [] });

  readonly mosaico = computed(() =>
    this.categorias()
      .filter((c) => IMAGENES[c.nombre] && c.nombre !== 'Tarjetas de regalo')
      .slice(0, 4)
      .map((c) => ({ id: c.idCategoria, nombre: c.nombre, imagen: IMAGENES[c.nombre] }))
  );

  readonly regalos = computed(() => this.categorias().find((c) => c.nombre === 'Tarjetas de regalo')?.idCategoria);

  readonly primeros = computed(() => {
    const lista = this.destacados.datos() ?? [];
    const ofertas = lista.filter((p) => p.precioOferta);
    return [...ofertas, ...lista.filter((p) => !p.precioOferta)].slice(0, 4);
  });

  readonly tarjetas = [0, 1, 2, 3];

  readonly beneficios = [
    { icono: 'camion', titulo: 'Envío a todo México', texto: 'Recibe en 3 a 5 días hábiles' },
    { icono: 'candado', titulo: 'Pago seguro', texto: 'Tarjeta de crédito/débito o PayPal' },
    { icono: 'devolucion', titulo: 'Cambios fáciles', texto: 'Tienes 30 días para devoluciones' }
  ];

  constructor() {
    this.destacados.cargar();
  }
}
