import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { CuentaService } from '../../../servicios/cuenta.service';
import { CheckoutService } from '../../../servicios/checkout.service';
import { EstadoAppService } from '../../../core/estado-app.service';
import { ESTADOS_PEDIDO, IMAGEN_RESPALDO } from '../../../core/modelos';
import { Recurso, aErrorApi } from '../../../core/errores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { LogoComponent } from '../../../shared/logo/logo.component';
import { CodigosRegaloComponent } from '../../../shared/codigos-regalo/codigos-regalo.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';

@Component({
  selector: 'app-pedido-detalle',
  imports: [RouterLink, CurrencyPipe, DatePipe, IconoComponent, ModalComponent, LogoComponent, CodigosRegaloComponent, CargandoComponent, ErrorCargaComponent],
  templateUrl: './pedido-detalle.html',
  styleUrl: './pedido-detalle.css'
})
export default class PedidoDetalleComponent {
  private readonly cuenta = inject(CuentaService);
  private readonly checkout = inject(CheckoutService);
  private readonly app = inject(EstadoAppService);
  private readonly router = inject(Router);

  numero = input<string>('');
  readonly recurso = new Recurso(() => this.cuenta.pedido(Number(this.numero())));
  readonly pedido = this.recurso.datos;
  readonly estados = ESTADOS_PEDIDO;
  readonly respaldo = IMAGEN_RESPALDO;
  readonly confirmarCancelacion = signal(false);
  readonly cancelando = signal(false);
  readonly errorCancelar = signal<string | null>(null);

  soloDigital = computed(() => {
    const p = this.pedido();
    return !!p && p.costoEnvio === 0 && (p.detalles?.length ?? 0) > 0;
  });

  folio = computed(() => String(this.pedido()?.idPedido ?? '').padStart(6, '0'));

  seguimiento = computed(() => {
    const p = this.pedido();
    if (!p) return [];
    const paso = ['pendiente', 'pagado', 'enviado', 'entregado'].indexOf(p.estado);
    const pasos = [
      { titulo: 'Pedido realizado', detalle: p.fechaPedido, hecho: true, fecha: true },
      { titulo: 'Pago aprobado', detalle: p.pago?.fechaPago ?? 'Pendiente', hecho: paso >= 1, fecha: !!p.pago },
      { titulo: 'Enviado', detalle: p.numeroGuia ? `${p.paqueteria} · guía ${p.numeroGuia}` : 'Pendiente', hecho: paso >= 2, fecha: false },
      { titulo: 'Entregado', detalle: paso >= 3 ? 'Listo' : 'Pendiente', hecho: paso >= 3, fecha: false }
    ];
    if (this.soloDigital() && p.estado !== 'cancelado') {
      pasos.splice(2, 2, { titulo: 'Códigos entregados', detalle: paso >= 3 ? 'Abajo en esta página' : 'Al pagar', hecho: paso >= 3, fecha: false });
    }
    if (p.estado === 'cancelado') {
      return [pasos[0], { titulo: 'Pedido cancelado', detalle: 'No se hizo ningún cargo', hecho: true, fecha: false }];
    }
    return pasos;
  });

  constructor() {
    effect(() => {
      this.numero();
      untracked(() => this.recurso.cargar());
    });
  }

  pagar(): void {
    const p = this.pedido();
    if (!p) return;
    this.checkout.reiniciar();
    this.checkout.pedidoPendiente.set(p);
    this.router.navigate(['/checkout/pago']);
  }

  cancelar(): void {
    const p = this.pedido();
    if (!p) return;
    this.cancelando.set(true);
    this.errorCancelar.set(null);
    this.cuenta.cancelarPedido(p.idPedido).subscribe({
      next: (actualizado) => {
        this.cancelando.set(false);
        this.confirmarCancelacion.set(false);
        this.recurso.actualizar(actualizado);
        this.app.avisar('exito', 'Tu pedido se canceló');
      },
      error: (e) => {
        this.cancelando.set(false);
        this.errorCancelar.set(aErrorApi(e).mensaje);
      }
    });
  }

  imprimir(): void {
    window.print();
  }
}
