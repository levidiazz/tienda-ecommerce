import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CatalogoService } from '../../../servicios/catalogo.service';
import { CarritoService } from '../../../servicios/carrito.service';
import { CheckoutService } from '../../../servicios/checkout.service';
import { MetodoPago } from '../../../core/modelos';
import { Recurso } from '../../../core/errores';
import { Validar } from '../../../core/validadores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { PasosCheckout } from '../../../shared/pasos-checkout/pasos-checkout';
import { ResumenPedidoComponent } from '../../../shared/resumen-pedido/resumen-pedido.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { CampoDirective, ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';

@Component({
  selector: 'app-checkout-pago',
  imports: [RouterLink, ReactiveFormsModule, IconoComponent, PasosCheckout, ResumenPedidoComponent, CargandoComponent, ErrorCargaComponent, ErrorCampoComponent, CampoDirective],
  templateUrl: './checkout-pago.html',
  styleUrl: './checkout-pago.css'
})
export default class CheckoutPago {
  private readonly catalogo = inject(CatalogoService);
  private readonly carrito = inject(CarritoService);
  protected readonly checkout = inject(CheckoutService);
  private readonly router = inject(Router);

  readonly metodos = new Recurso(() => this.catalogo.metodosPago());
  readonly elegido = signal<MetodoPago | null>(this.checkout.metodo());
  readonly esTarjeta = computed(() => (this.elegido()?.nombre ?? '').toLowerCase().includes('tarjeta'));
  readonly errorMetodo = signal<string | null>(null);

  readonly formulario = inject(FormBuilder).nonNullable.group({
    numeroTarjeta: [''],
    titular: [''],
    vencimiento: [''],
    cvv: [''],
    referenciaPaypal: ['']
  });

  constructor() {
    if (!this.checkout.pedidoPendiente() && (this.carrito.articulos().length === 0 || !this.checkout.direccion())) {
      this.router.navigate([this.carrito.articulos().length ? '/checkout/direccion' : '/carrito']);
      return;
    }
    const previa = this.checkout.solicitud();
    if (previa) {
      this.formulario.patchValue({ numeroTarjeta: previa.numeroTarjeta ?? '', titular: previa.titular ?? '', vencimiento: previa.vencimiento ?? '', referenciaPaypal: previa.referenciaPaypal ?? '' });
    }
    this.metodos.cargar();
    effect(() => {
      const lista = this.metodos.datos();
      if (lista && !untracked(this.elegido)) {
        untracked(() => this.elegido.set(lista.find((m) => m.activo !== false) ?? null));
      }
    });
    effect(() => {
      const tarjeta = this.esTarjeta();
      untracked(() => this.ajustarValidaciones(tarjeta));
    });
  }

  private ajustarValidaciones(tarjeta: boolean): void {
    const c = this.formulario.controls;
    c.numeroTarjeta.setValidators(tarjeta ? [Validar.obligatorio('Escribe el número de la tarjeta'), Validar.tarjeta()] : []);
    c.titular.setValidators(tarjeta ? [Validar.obligatorio('Escribe el nombre como aparece en la tarjeta'), Validar.nombre(80)] : []);
    c.vencimiento.setValidators(tarjeta ? [Validar.obligatorio('Escribe la fecha de vencimiento'), Validar.vencimiento()] : []);
    c.cvv.setValidators(tarjeta ? [Validar.obligatorio('Escribe el CVV'), Validar.cvv()] : []);
    c.referenciaPaypal.setValidators(tarjeta ? [] : [Validar.obligatorio('Escribe el folio que te dio PayPal'), Validar.referenciaPaypal()]);
    Object.values(c).forEach((control) => control.updateValueAndValidity());
  }

  formatearTarjeta(valor: string): void {
    const digitos = valor.replace(/\D/g, '').slice(0, 19);
    this.formulario.controls.numeroTarjeta.setValue(digitos.replace(/(.{4})/g, '$1 ').trim());
  }

  formatearVencimiento(valor: string): void {
    const digitos = valor.replace(/\D/g, '').slice(0, 4);
    this.formulario.controls.vencimiento.setValue(digitos.length > 2 ? `${digitos.slice(0, 2)}/${digitos.slice(2)}` : digitos);
  }

  continuar(): void {
    const metodo = this.elegido();
    if (!metodo) {
      this.errorMetodo.set('Elige cómo quieres pagar');
      return;
    }
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) return;
    const v = this.formulario.getRawValue();
    this.checkout.metodo.set(metodo);
    this.checkout.solicitud.set(this.esTarjeta()
      ? { idMetodo: metodo.idMetodo, numeroTarjeta: v.numeroTarjeta.replace(/\s/g, ''), titular: v.titular.trim(), vencimiento: v.vencimiento.trim(), cvv: v.cvv.trim() }
      : { idMetodo: metodo.idMetodo, referenciaPaypal: v.referenciaPaypal.trim().toUpperCase() });
    this.router.navigate(['/checkout/confirmar']);
  }
}
