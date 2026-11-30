import { Component, computed, effect, inject, input, untracked } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { IMAGEN_RESPALDO, Producto, precioFinal } from '../../core/modelos';
import { IconoComponent } from '../icono/icono.component';
import { EstrellasComponent } from '../estrellas/estrellas.component';
import { FavoritosService } from '../../servicios/favoritos.service';
import { SesionService } from '../../servicios/sesion.service';
import { CarritoService } from '../../servicios/carrito.service';
import { EstadoAppService } from '../../core/estado-app.service';

const TEXTO_OPCION: Record<string, string> = {
  talla: 'Elige talla',
  numero: 'Elige número',
  capacidad: 'Elige versión',
  presentacion: 'Elige presentación'
};

@Component({
  selector: 'app-tarjeta-producto',
  imports: [RouterLink, CurrencyPipe, IconoComponent, EstrellasComponent],
  templateUrl: './tarjeta-producto.component.html',
  styleUrl: './tarjeta-producto.component.css'
})
export class TarjetaProductoComponent {
  private readonly favoritos = inject(FavoritosService);
  private readonly sesion = inject(SesionService);
  private readonly carrito = inject(CarritoService);
  private readonly app = inject(EstadoAppService);

  producto = input.required<Producto>();
  readonly respaldo = IMAGEN_RESPALDO;

  favorito = computed(() => this.favoritos.skus().has(this.producto().sku));
  precio = computed(() => precioFinal(this.producto()));
  agotado = computed(() => (this.producto().stockTotal ?? 0) <= 0 || this.producto().activo === false);

  descuento = computed(() => {
    const p = this.producto();
    return p.precioOferta ? Math.round((1 - p.precioOferta / p.precio) * 100) : 0;
  });

  textoOpcion = computed(() => TEXTO_OPCION[this.producto().tipoOpciones] ?? '');

  constructor() {
    effect(() => {
      if (this.sesion.usuario()) untracked(() => this.favoritos.asegurar());
    });
  }

  alternarFavorito(): void {
    this.favoritos.alternar(this.producto().sku);
  }

  agregar(): void {
    const p = this.producto();
    const error = this.carrito.agregar({
      sku: p.sku,
      nombre: p.nombre,
      imagenUrl: p.imagenUrl,
      precio: this.precio(),
      cantidad: 1,
      disponible: p.stockTotal ?? 0,
      requiereEnvio: p.requiereEnvio !== false
    });
    this.app.avisar(error ? 'error' : 'exito', error ?? `${p.nombre} se agregó al carrito`);
  }

  imagenRota(evento: Event): void {
    (evento.target as HTMLImageElement).src = this.respaldo;
  }
}
