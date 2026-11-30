import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CatalogoService } from '../../../servicios/catalogo.service';
import { CarritoService, MAXIMO_POR_ARTICULO } from '../../../servicios/carrito.service';
import { FavoritosService } from '../../../servicios/favoritos.service';
import { SesionService } from '../../../servicios/sesion.service';
import { EstadoAppService } from '../../../core/estado-app.service';
import { IMAGEN_RESPALDO, Miga, Variante, precioFinal, textoVariante } from '../../../core/modelos';
import { Recurso } from '../../../core/errores';
import { Validar } from '../../../core/validadores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { EstrellasComponent } from '../../../shared/estrellas/estrellas.component';
import { MigasComponent } from '../../../shared/migas/migas.component';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';

type Pestana = 'descripcion' | 'envio';

const ETIQUETA_OPCION: Record<string, string> = {
  talla: 'Talla',
  numero: 'Número',
  capacidad: 'Versión',
  presentacion: 'Presentación'
};

@Component({
  selector: 'app-producto',
  imports: [RouterLink, CurrencyPipe, ReactiveFormsModule, IconoComponent, EstrellasComponent, MigasComponent, ModalComponent, CargandoComponent, ErrorCargaComponent, ErrorCampoComponent],
  templateUrl: './producto.component.html',
  styleUrl: './producto.component.css'
})
export class ProductoComponent {
  private readonly catalogo = inject(CatalogoService);
  private readonly carrito = inject(CarritoService);
  private readonly favoritos = inject(FavoritosService);
  private readonly sesion = inject(SesionService);
  private readonly app = inject(EstadoAppService);
  private readonly router = inject(Router);

  sku = input<string>('');
  pestana = signal<Pestana>('descripcion');
  guiaAbierta = signal(false);
  varianteElegida = signal<Variante | null>(null);
  errorOpcion = signal<string | null>(null);
  readonly respaldo = IMAGEN_RESPALDO;

  readonly recurso = new Recurso(() => this.catalogo.producto(this.sku()));
  readonly producto = this.recurso.datos;
  readonly cantidad = new FormControl('1', { nonNullable: true });

  etiquetaOpcion = computed(() => ETIQUETA_OPCION[this.producto()?.tipoOpciones ?? ''] ?? '');
  variantes = computed(() => (this.producto()?.variantes ?? []).filter((v) => v.activo !== false));
  tieneOpciones = computed(() => (this.producto()?.tipoOpciones ?? 'ninguna') !== 'ninguna');
  favorito = computed(() => this.favoritos.skus().has(this.sku().toUpperCase()));

  precio = computed(() => {
    const p = this.producto();
    if (!p) return 0;
    return precioFinal(p) + (this.varianteElegida()?.precioExtra ?? 0);
  });

  ahorro = computed(() => {
    const p = this.producto();
    return p?.precioOferta ? p.precio - p.precioOferta : 0;
  });

  disponible = computed(() => {
    const p = this.producto();
    if (!p) return 0;
    if (this.tieneOpciones()) return this.varianteElegida()?.stock ?? 0;
    return p.stockTotal ?? 0;
  });

  agotado = computed(() => (this.producto()?.stockTotal ?? 0) <= 0 || this.producto()?.activo === false);

  textoDisponibilidad = computed(() => {
    if (this.agotado()) return 'Producto agotado';
    if (this.tieneOpciones() && !this.varianteElegida()) return `Elige ${this.etiquetaOpcion().toLowerCase()} para ver disponibilidad`;
    const n = this.disponible();
    return n <= 0 ? 'Esta opción está agotada' : n <= 5 ? `¡Solo quedan ${n}!` : `${n} disponibles`;
  });

  migas = computed<Miga[]>(() => {
    const p = this.producto();
    return p
      ? [{ texto: 'Inicio', ruta: '/' }, { texto: p.categorias?.[0] ?? 'Tienda', ruta: '/catalogo' }, { texto: p.nombre }]
      : [{ texto: 'Inicio', ruta: '/' }, { texto: 'Producto' }];
  });

  readonly tablaTallas = [
    ['CH', '92', '68', '42'],
    ['M', '100', '71', '45'],
    ['G', '108', '74', '48'],
    ['XG', '116', '77', '51']
  ];

  constructor() {
    effect(() => {
      if (this.sesion.usuario()) untracked(() => this.favoritos.asegurar());
    });
    effect(() => {
      this.sku();
      untracked(() => {
        this.varianteElegida.set(null);
        this.cantidad.setValue('1');
        this.recurso.cargar();
      });
    });
    effect(() => {
      const limite = Math.max(1, Math.min(MAXIMO_POR_ARTICULO, this.disponible()));
      untracked(() => {
        this.cantidad.setValidators([Validar.obligatorio('Escribe la cantidad'), Validar.entero(1, limite)]);
        this.cantidad.updateValueAndValidity();
      });
    });
  }

  texto(v: Variante): string {
    return textoVariante(v);
  }

  elegir(v: Variante): void {
    this.varianteElegida.set(v);
    this.errorOpcion.set(null);
  }

  imagenRota(evento: Event): void {
    (evento.target as HTMLImageElement).src = this.respaldo;
  }

  alternarFavorito(): void {
    const p = this.producto();
    if (p) this.favoritos.alternar(p.sku);
  }

  agregar(irAPagar = false): void {
    const p = this.producto();
    if (!p) return;
    const variante = this.varianteElegida();
    if (this.tieneOpciones() && !variante) {
      this.errorOpcion.set(`Elige ${this.etiquetaOpcion().toLowerCase()} antes de agregar`);
      return;
    }
    this.cantidad.markAsTouched();
    if (this.cantidad.invalid) return;
    const error = this.carrito.agregar({
      sku: p.sku,
      idVariante: variante?.idVariante,
      nombre: p.nombre,
      imagenUrl: p.imagenUrl,
      detalle: variante ? textoVariante(variante) : undefined,
      precio: this.precio(),
      cantidad: Number(this.cantidad.value),
      disponible: this.disponible(),
      requiereEnvio: p.requiereEnvio !== false
    });
    if (error) {
      this.app.avisar('error', error);
      return;
    }
    if (irAPagar) {
      this.router.navigate(['/checkout/direccion']);
    } else {
      this.app.avisar('exito', `${p.nombre} se agregó al carrito`);
    }
  }
}
