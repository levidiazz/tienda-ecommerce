import { Injectable, signal } from '@angular/core';
import { Direccion, MetodoPago, Pago, Pedido, SolicitudPago } from '../core/modelos';

export interface ResultadoPago {
  pedido: Pedido;
  pago?: Pago;
  error?: string;
}

@Injectable({ providedIn: 'root' })
export class CheckoutService {
  readonly direccion = signal<Direccion | null>(null);
  readonly metodo = signal<MetodoPago | null>(null);
  readonly solicitud = signal<SolicitudPago | null>(null);
  readonly pedidoPendiente = signal<Pedido | null>(null);
  readonly resultado = signal<ResultadoPago | null>(null);

  descripcionPago(): string {
    const s = this.solicitud();
    if (!s) return '';
    if (s.codigoRegalo) return `Tarjeta de regalo · ${s.codigoRegalo}`;
    if (s.numeroTarjeta) return `Tarjeta terminación ${s.numeroTarjeta.replace(/\D/g, '').slice(-4)}`;
    return `PayPal · folio ${s.referenciaPaypal}`;
  }

  olvidarPago(): void {
    this.solicitud.set(null);
  }

  reiniciar(): void {
    this.direccion.set(null);
    this.metodo.set(null);
    this.solicitud.set(null);
    this.pedidoPendiente.set(null);
  }
}
