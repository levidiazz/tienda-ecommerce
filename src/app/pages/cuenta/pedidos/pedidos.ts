import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CuentaService } from '../../../servicios/cuenta.service';
import { ESTADOS_PEDIDO, EstadoPedido, IMAGEN_RESPALDO, Pedido } from '../../../core/modelos';
import { Recurso } from '../../../core/errores';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { EstadoVacioComponent } from '../../../shared/estado-vacio/estado-vacio.component';

type Filtro = 'todos' | 'proceso' | 'entregados' | 'cancelados';

const GRUPOS: Record<Filtro, EstadoPedido[]> = {
  todos: ['pendiente', 'pagado', 'enviado', 'entregado', 'cancelado'],
  proceso: ['pendiente', 'pagado', 'enviado'],
  entregados: ['entregado'],
  cancelados: ['cancelado']
};

@Component({
  selector: 'app-pedidos',
  imports: [RouterLink, CurrencyPipe, DatePipe, CargandoComponent, ErrorCargaComponent, EstadoVacioComponent],
  templateUrl: './pedidos.html',
  styleUrl: './pedidos.css'
})
export default class Pedidos {
  private readonly cuenta = inject(CuentaService);
  readonly pedidos = new Recurso(() => this.cuenta.pedidos());
  readonly filtro = signal<Filtro>('todos');
  readonly estados = ESTADOS_PEDIDO;
  readonly respaldo = IMAGEN_RESPALDO;
  readonly filtros: { valor: Filtro; texto: string }[] = [
    { valor: 'todos', texto: 'Todos' },
    { valor: 'proceso', texto: 'En proceso' },
    { valor: 'entregados', texto: 'Entregados' },
    { valor: 'cancelados', texto: 'Cancelados' }
  ];

  visibles = computed(() => (this.pedidos.datos() ?? []).filter((p) => GRUPOS[this.filtro()].includes(p.estado)));

  constructor() {
    this.pedidos.cargar();
  }

  numero(p: Pedido): string {
    return String(p.idPedido).padStart(6, '0');
  }

  resumen(p: Pedido): string {
    return (p.detalles ?? []).map((d) => `${d.nombre}${d.variante ? ' (' + d.variante + ')' : ''}${d.cantidad > 1 ? ' ×' + d.cantidad : ''}`).join(' · ');
  }

  nota(p: Pedido): string {
    switch (p.estado) {
      case 'pendiente': return 'Falta completar el pago.';
      case 'pagado': return 'Estamos preparando tu envío.';
      case 'enviado': return `${p.paqueteria ?? 'Paquetería'} · guía ${p.numeroGuia ?? ''}`;
      case 'entregado': return 'Tu pedido fue entregado.';
      default: return 'El pedido se canceló y no se hizo ningún cargo.';
    }
  }
}
