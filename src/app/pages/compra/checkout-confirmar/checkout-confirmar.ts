import { Component, computed, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CarritoService } from '../../../servicios/carrito.service';
import { CheckoutService } from '../../../servicios/checkout.service';
import { SesionService } from '../../../servicios/sesion.service';
import { IMAGEN_RESPALDO } from '../../../core/modelos';
import { Validar } from '../../../core/validadores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { PasosCheckout } from '../../../shared/pasos-checkout/pasos-checkout';
import { ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';

@Component({
  selector: 'app-checkout-confirmar',
  imports: [CurrencyPipe, RouterLink, ReactiveFormsModule, IconoComponent, PasosCheckout, ErrorCampoComponent],
  templateUrl: './checkout-confirmar.html',
  styleUrl: './checkout-confirmar.css'
})
export default class CheckoutConfirmar {
  protected readonly carrito = inject(CarritoService);
  protected readonly checkout = inject(CheckoutService);
  protected readonly sesion = inject(SesionService);
  private readonly router = inject(Router);

  readonly respaldo = IMAGEN_RESPALDO;
  readonly terminos = new FormControl(false, { nonNullable: true, validators: [Validar.obligatorio('Acepta los términos para continuar')] });

  readonly pendiente = this.checkout.pedidoPendiente;
  readonly direccion = computed(() => this.pendiente()?.direccion ?? this.checkout.direccion());
  readonly renglones = computed(() => {
    const p = this.pendiente();
    if (p) return (p.detalles ?? []).map((d) => ({ clave: String(d.idDetalle), nombre: d.nombre ?? d.sku, imagenUrl: d.imagenUrl, detalle: d.variante, cantidad: d.cantidad, importe: d.importe }));
    return this.carrito.articulos().map((a) => ({ clave: this.carrito.clave(a), nombre: a.nombre, imagenUrl: a.imagenUrl, detalle: a.detalle, cantidad: a.cantidad, importe: a.precio * a.cantidad }));
  });
  readonly subtotal = computed(() => this.pendiente()?.subtotal ?? this.carrito.subtotal());
  readonly envio = computed(() => this.pendiente()?.costoEnvio ?? this.carrito.envio());
  readonly total = computed(() => this.pendiente()?.total ?? this.carrito.total());

  constructor() {
    if (!this.checkout.solicitud() || (!this.pendiente() && (!this.checkout.direccion() || this.carrito.articulos().length === 0))) {
      this.router.navigate(['/checkout/pago']);
    }
  }

  pagar(): void {
    this.terminos.markAsTouched();
    if (this.terminos.invalid) return;
    this.router.navigate(['/pago/procesando']);
  }
}
