import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, of, switchMap, tap } from 'rxjs';
import { CarritoService } from '../../../servicios/carrito.service';
import { CheckoutService } from '../../../servicios/checkout.service';
import { CuentaService } from '../../../servicios/cuenta.service';
import { Pedido } from '../../../core/modelos';
import { aErrorApi } from '../../../core/errores';
import { IconoComponent } from '../../../shared/icono/icono.component';

type Paso = 'pedido' | 'pago' | 'comprobante';

@Component({
  selector: 'app-pago-procesando',
  imports: [IconoComponent],
  templateUrl: './pago-procesando.html',
  styleUrl: '../pago-resultado.css'
})
export default class PagoProcesando {
  private readonly carrito = inject(CarritoService);
  private readonly checkout = inject(CheckoutService);
  private readonly cuenta = inject(CuentaService);
  private readonly router = inject(Router);

  readonly paso = signal<Paso>('pedido');

  constructor() {
    const solicitud = this.checkout.solicitud();
    const pendiente = this.checkout.pedidoPendiente();
    const direccion = this.checkout.direccion();
    if (!solicitud || (!pendiente && (!direccion || this.carrito.articulos().length === 0))) {
      this.router.navigate(['/carrito'], { replaceUrl: true });
      return;
    }
    const desdeCarrito = !pendiente;
    let pedidoCreado: Pedido | null = pendiente;
    const pedido$: Observable<Pedido> = pendiente
      ? of(pendiente)
      : this.cuenta.crearPedido({ idDireccion: direccion!.idDireccion!, articulos: this.carrito.paraPedido() }).pipe(tap((p) => (pedidoCreado = p)));

    pedido$.pipe(
      tap(() => this.paso.set('pago')),
      switchMap((p) => this.cuenta.pagar(p.idPedido, solicitud).pipe(switchMap((pago) => {
        this.paso.set('comprobante');
        return this.cuenta.pedido(p.idPedido).pipe(tap((completo) => this.checkout.resultado.set({ pedido: completo, pago })));
      })))
    ).subscribe({
      next: () => {
        if (desdeCarrito) this.carrito.vaciar();
        this.checkout.reiniciar();
        this.router.navigate(['/pago/aprobado'], { replaceUrl: true });
      },
      error: (e) => {
        const error = aErrorApi(e);
        this.checkout.olvidarPago();
        if (pedidoCreado) {
          if (desdeCarrito) this.carrito.vaciar();
          this.checkout.pedidoPendiente.set(pedidoCreado);
        }
        this.checkout.resultado.set({ pedido: pedidoCreado!, error: error.mensaje });
        this.router.navigate(['/pago/rechazado'], { replaceUrl: true });
      }
    });
  }
}
