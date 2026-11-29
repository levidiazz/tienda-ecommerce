import { Component, computed, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../servicios/admin.service';
import { ESTADOS_PEDIDO, IMAGEN_RESPALDO } from '../../../core/modelos';
import { Recurso } from '../../../core/errores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, CurrencyPipe, DatePipe, IconoComponent, CargandoComponent, ErrorCargaComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['../admin.css', './dashboard.component.css']
})
export class DashboardComponent {
  private readonly admin = inject(AdminService);
  readonly resumen = new Recurso(() => this.admin.dashboard());
  readonly estados = ESTADOS_PEDIDO;
  readonly respaldo = IMAGEN_RESPALDO;

  readonly maximo = computed(() => Math.max(1, ...(this.resumen.datos()?.ventasPorDia ?? []).map((v) => v.monto)));

  constructor() {
    this.resumen.cargar();
  }

  dia(fecha: string): Date {
    return new Date(`${fecha}T00:00:00`);
  }
}
