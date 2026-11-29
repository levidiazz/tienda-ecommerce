import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { AdminService } from '../../../servicios/admin.service';
import { Recurso } from '../../../core/errores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { EstadoVacioComponent } from '../../../shared/estado-vacio/estado-vacio.component';
import { exportarCsv } from '../exportar';

const CLASE: Record<string, string> = { aprobado: 'entregado', rechazado: 'cancelado', reembolsado: 'pendiente' };

@Component({
  selector: 'app-admin-pagos',
  imports: [CurrencyPipe, DatePipe, IconoComponent, CargandoComponent, ErrorCargaComponent, EstadoVacioComponent],
  templateUrl: './pagos.component.html',
  styleUrl: '../admin.css'
})
export class AdminPagosComponent {
  private readonly admin = inject(AdminService);
  readonly pagos = new Recurso(() => this.admin.pagos());
  readonly q = signal('');
  readonly metodo = signal('');
  readonly estado = signal('');

  readonly metodos = computed(() => [...new Set((this.pagos.datos() ?? []).map((p) => p.metodo))]);

  readonly visibles = computed(() => {
    const q = this.q().trim().toLowerCase().replace('#', '');
    return (this.pagos.datos() ?? []).filter((p) =>
      (!this.metodo() || p.metodo === this.metodo()) &&
      (!this.estado() || p.estado === this.estado()) &&
      (!q || p.referencia.toLowerCase().includes(q) || String(p.idPedido).includes(q) || (p.cliente ?? '').toLowerCase().includes(q)));
  });

  readonly totales = computed(() => {
    const lista = this.pagos.datos() ?? [];
    const suma = (estado: string) => lista.filter((p) => p.estado === estado).reduce((s, p) => s + p.monto, 0);
    const cuenta = (estado: string) => lista.filter((p) => p.estado === estado).length;
    return {
      cobrado: suma('aprobado'), aprobados: cuenta('aprobado'),
      rechazado: suma('rechazado'), rechazados: cuenta('rechazado'),
      reembolsado: suma('reembolsado'), reembolsados: cuenta('reembolsado'),
      tasa: lista.length ? Math.round((cuenta('aprobado') / lista.length) * 100) : 0
    };
  });

  constructor() {
    this.pagos.cargar();
  }

  clase(estado: string): string {
    return CLASE[estado] ?? 'enviado';
  }

  exportar(): void {
    exportarCsv('pagos', ['Referencia', 'Pedido', 'Cliente', 'Fecha', 'Método', 'Estado', 'Monto'],
      this.visibles().map((p) => [p.referencia, p.idPedido, p.cliente ?? '', p.fechaPago.slice(0, 16).replace('T', ' '), p.metodo, p.estado, p.monto]));
  }
}
