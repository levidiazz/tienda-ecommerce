import { Component, inject, signal } from '@angular/core';
import { CuentaService } from '../../../servicios/cuenta.service';
import { EstadoAppService } from '../../../core/estado-app.service';
import { Direccion } from '../../../core/modelos';
import { Recurso, aErrorApi } from '../../../core/errores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { FormularioDireccion } from '../../../shared/formulario-direccion/formulario-direccion';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { EstadoVacioComponent } from '../../../shared/estado-vacio/estado-vacio.component';

@Component({
  selector: 'app-direcciones',
  imports: [IconoComponent, ModalComponent, FormularioDireccion, CargandoComponent, ErrorCargaComponent, EstadoVacioComponent],
  templateUrl: './direcciones.html',
  styleUrl: './direcciones.css'
})
export default class Direcciones {
  private readonly cuenta = inject(CuentaService);
  private readonly app = inject(EstadoAppService);

  readonly direcciones = new Recurso(() => this.cuenta.direcciones());
  readonly formularioAbierto = signal(false);
  readonly editando = signal<Direccion | null>(null);
  readonly eliminar = signal<Direccion | null>(null);
  readonly ocupado = signal(false);
  readonly errorAccion = signal<string | null>(null);

  constructor() {
    this.direcciones.cargar();
  }

  nueva(): void {
    this.editando.set(null);
    this.formularioAbierto.set(true);
  }

  editar(d: Direccion): void {
    this.editando.set(d);
    this.formularioAbierto.set(true);
  }

  guardada(): void {
    this.formularioAbierto.set(false);
    this.app.avisar('exito', this.editando() ? 'La dirección se actualizó' : 'La dirección se guardó');
    this.direcciones.cargar();
  }

  hacerPrincipal(d: Direccion): void {
    this.ocupado.set(true);
    this.cuenta.hacerPrincipal(d.idDireccion!).subscribe({
      next: (lista) => {
        this.ocupado.set(false);
        this.direcciones.actualizar(lista);
        this.app.avisar('exito', 'Ahora es tu dirección principal');
      },
      error: (e) => {
        this.ocupado.set(false);
        this.app.avisar('error', aErrorApi(e).mensaje);
      }
    });
  }

  confirmarEliminar(): void {
    const d = this.eliminar();
    if (!d) return;
    this.ocupado.set(true);
    this.errorAccion.set(null);
    this.cuenta.eliminarDireccion(d.idDireccion!).subscribe({
      next: () => {
        this.ocupado.set(false);
        this.eliminar.set(null);
        this.app.avisar('exito', 'La dirección se eliminó');
        this.direcciones.cargar();
      },
      error: (e) => {
        this.ocupado.set(false);
        this.errorAccion.set(aErrorApi(e).mensaje);
      }
    });
  }
}
