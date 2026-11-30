import { Component, computed, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { CheckoutService } from '../../../servicios/checkout.service';
import { SesionService } from '../../../servicios/sesion.service';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { CodigosRegaloComponent } from '../../../shared/codigos-regalo/codigos-regalo.component';

@Component({
  selector: 'app-pago-aprobado',
  imports: [RouterLink, CurrencyPipe, DatePipe, IconoComponent, CodigosRegaloComponent],
  templateUrl: './pago-aprobado.html',
  styleUrl: '../pago-resultado.css'
})
export default class PagoAprobado {
  protected readonly sesion = inject(SesionService);
  readonly resultado = inject(CheckoutService).resultado;
  readonly folio = computed(() => String(this.resultado()?.pedido.idPedido ?? '').padStart(6, '0'));
  readonly entrega = computed(() => {
    const inicio = new Date();
    inicio.setDate(inicio.getDate() + 3);
    const fin = new Date();
    fin.setDate(fin.getDate() + 5);
    return { inicio, fin };
  });

  constructor() {
    if (!this.resultado()?.pago) inject(Router).navigate(['/cuenta/pedidos'], { replaceUrl: true });
  }
}
