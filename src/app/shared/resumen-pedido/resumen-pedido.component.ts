import { Component, computed, inject, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { IconoComponent } from '../icono/icono.component';
import { CarritoService } from '../../servicios/carrito.service';
import { IMAGEN_RESPALDO, Pedido } from '../../core/modelos';

interface Renglon {
  clave: string;
  nombre: string;
  imagenUrl?: string;
  detalle?: string;
  cantidad: number;
  precio: number;
}

@Component({
  selector: 'app-resumen-pedido',
  imports: [CurrencyPipe, IconoComponent],
  templateUrl: './resumen-pedido.component.html',
  styleUrl: './resumen-pedido.component.css'
})
export class ResumenPedidoComponent {
  private readonly carrito = inject(CarritoService);
  mostrarProductos = input<boolean>(true);
  pedido = input<Pedido | null>(null);
  readonly respaldo = IMAGEN_RESPALDO;

  renglones = computed<Renglon[]>(() => {
    const p = this.pedido();
    if (p) {
      return (p.detalles ?? []).map((d) => ({ clave: String(d.idDetalle), nombre: d.nombre ?? d.sku, imagenUrl: d.imagenUrl, detalle: d.variante, cantidad: d.cantidad, precio: d.precioUnitario }));
    }
    return this.carrito.articulos().map((a) => ({ clave: this.carrito.clave(a), nombre: a.nombre, imagenUrl: a.imagenUrl, detalle: a.detalle, cantidad: a.cantidad, precio: a.precio }));
  });

  piezas = computed(() => this.renglones().reduce((s, r) => s + r.cantidad, 0));
  subtotal = computed(() => this.pedido()?.subtotal ?? this.carrito.subtotal());
  envio = computed(() => this.pedido()?.costoEnvio ?? this.carrito.envio());
  total = computed(() => this.pedido()?.total ?? this.carrito.total());
}
