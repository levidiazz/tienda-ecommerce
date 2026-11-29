import { Component, effect, inject, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CuentaService } from '../../../servicios/cuenta.service';
import { CarritoService } from '../../../servicios/carrito.service';
import { CheckoutService } from '../../../servicios/checkout.service';
import { Direccion } from '../../../core/modelos';
import { Recurso } from '../../../core/errores';
import { PasosCheckout } from '../../../shared/pasos-checkout/pasos-checkout';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { FormularioDireccion } from '../../../shared/formulario-direccion/formulario-direccion';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { ResumenPedidoComponent } from '../../../shared/resumen-pedido/resumen-pedido.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';

@Component({
  selector: 'app-checkout-direccion',
  imports: [RouterLink, IconoComponent, PasosCheckout, ResumenPedidoComponent, ModalComponent, FormularioDireccion, CargandoComponent, ErrorCargaComponent],
  templateUrl: './checkout-direccion.html',
  styleUrl: './checkout-direccion.css'
})
export default class CheckoutDireccion {
  private readonly cuenta = inject(CuentaService);
  protected readonly carrito = inject(CarritoService);
  private readonly checkout = inject(CheckoutService);
  private readonly router = inject(Router);

  readonly direcciones = new Recurso(() => this.cuenta.direcciones());
  readonly elegida = signal<number | null>(this.checkout.direccion()?.idDireccion ?? null);
  readonly formularioAbierto = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    if (this.carrito.articulos().length === 0) {
      this.router.navigate(['/carrito']);
      return;
    }
    this.checkout.pedidoPendiente.set(null);
    this.direcciones.cargar();
    effect(() => {
      const lista = this.direcciones.datos();
      if (lista && !untracked(this.elegida)) {
        untracked(() => this.elegida.set(lista.find((d) => d.esPrincipal)?.idDireccion ?? lista[0]?.idDireccion ?? null));
      }
    });
  }

  guardada(d: Direccion): void {
    this.formularioAbierto.set(false);
    this.elegida.set(d.idDireccion ?? null);
    this.direcciones.cargar();
  }

  continuar(): void {
    const d = this.direcciones.datos()?.find((x) => x.idDireccion === this.elegida());
    if (!d) {
      this.error.set('Elige a dónde enviamos tu pedido o agrega una dirección.');
      return;
    }
    this.error.set(null);
    this.checkout.direccion.set(d);
    this.router.navigate(['/checkout/pago']);
  }
}
