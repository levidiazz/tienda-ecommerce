import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CheckoutService } from '../../../servicios/checkout.service';
import { IconoComponent } from '../../../shared/icono/icono.component';

@Component({
  selector: 'app-pago-rechazado',
  imports: [RouterLink, IconoComponent],
  templateUrl: './pago-rechazado.html',
  styleUrl: '../pago-resultado.css'
})
export default class PagoRechazado {
  protected readonly checkout = inject(CheckoutService);
  readonly resultado = this.checkout.resultado;
}
