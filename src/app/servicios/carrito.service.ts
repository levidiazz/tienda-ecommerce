import { Injectable, computed, effect, signal } from '@angular/core';
import { ArticuloPedido } from '../core/modelos';

export interface ArticuloCarrito {
  sku: string;
  idVariante?: number;
  nombre: string;
  imagenUrl?: string;
  detalle?: string;
  precio: number;
  cantidad: number;
  disponible: number;
  requiereEnvio: boolean;
}

const CLAVE = 'tienda.carrito';
export const MAXIMO_POR_ARTICULO = 20;
export const MAXIMO_ARTICULOS = 50;
export const COSTO_ENVIO = 99;

function leer(): ArticuloCarrito[] {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    return Array.isArray(guardado) ? guardado.filter((a) => typeof a?.sku === 'string' && Number.isInteger(a?.cantidad)) : [];
  } catch {
    return [];
  }
}

@Injectable({ providedIn: 'root' })
export class CarritoService {
  readonly articulos = signal<ArticuloCarrito[]>(leer());
  readonly cantidad = computed(() => this.articulos().reduce((s, a) => s + a.cantidad, 0));
  readonly subtotal = computed(() => this.articulos().reduce((s, a) => s + a.precio * a.cantidad, 0));
  readonly envio = computed(() => (this.articulos().some((a) => a.requiereEnvio) ? COSTO_ENVIO : 0));
  readonly total = computed(() => this.subtotal() + this.envio());

  constructor() {
    effect(() => localStorage.setItem(CLAVE, JSON.stringify(this.articulos())));
  }

  clave(a: Pick<ArticuloCarrito, 'sku' | 'idVariante'>): string {
    return `${a.sku}#${a.idVariante ?? ''}`;
  }

  agregar(articulo: ArticuloCarrito): string | null {
    const lista = [...this.articulos()];
    const existente = lista.find((a) => this.clave(a) === this.clave(articulo));
    const limite = Math.min(MAXIMO_POR_ARTICULO, articulo.disponible);
    if (existente) {
      const nueva = existente.cantidad + articulo.cantidad;
      if (nueva > limite) return `Solo puedes llevar ${limite} piezas de este producto`;
      existente.cantidad = nueva;
      existente.disponible = articulo.disponible;
    } else {
      if (lista.length >= MAXIMO_ARTICULOS) return `El carrito admite máximo ${MAXIMO_ARTICULOS} productos distintos`;
      if (articulo.cantidad > limite) return `Solo puedes llevar ${limite} piezas de este producto`;
      lista.push({ ...articulo });
    }
    this.articulos.set(lista);
    return null;
  }

  cambiarCantidad(clave: string, cantidad: number): string | null {
    const lista = this.articulos().map((a) => ({ ...a }));
    const articulo = lista.find((a) => this.clave(a) === clave);
    if (!articulo) return null;
    const limite = Math.min(MAXIMO_POR_ARTICULO, articulo.disponible);
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > limite) {
      return `La cantidad debe estar entre 1 y ${limite}`;
    }
    articulo.cantidad = cantidad;
    this.articulos.set(lista);
    return null;
  }

  quitar(clave: string): void {
    this.articulos.set(this.articulos().filter((a) => this.clave(a) !== clave));
  }

  vaciar(): void {
    this.articulos.set([]);
  }

  paraPedido(): ArticuloPedido[] {
    return this.articulos().map((a) => ({ sku: a.sku, idVariante: a.idVariante, cantidad: a.cantidad }));
  }
}
