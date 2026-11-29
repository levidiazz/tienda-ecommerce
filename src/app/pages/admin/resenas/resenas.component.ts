import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../servicios/admin.service';
import { EstadoAppService } from '../../../core/estado-app.service';
import { Resena } from '../../../core/modelos';
import { Recurso, aErrorApi } from '../../../core/errores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { EstrellasComponent } from '../../../shared/estrellas/estrellas.component';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { EstadoVacioComponent } from '../../../shared/estado-vacio/estado-vacio.component';

@Component({
  selector: 'app-admin-resenas',
  imports: [DatePipe, RouterLink, IconoComponent, EstrellasComponent, ModalComponent, CargandoComponent, ErrorCargaComponent, EstadoVacioComponent],
  templateUrl: './resenas.component.html',
  styleUrl: '../admin.css'
})
export class AdminResenasComponent {
  private readonly admin = inject(AdminService);
  private readonly app = inject(EstadoAppService);
  readonly resenas = new Recurso(() => this.admin.resenas());
  readonly filtro = signal(0);
  readonly eliminar = signal<Resena | null>(null);
  readonly guardando = signal(false);
  readonly filtros = [
    { valor: 0, texto: 'Todas' },
    { valor: 5, texto: '5 ★' },
    { valor: 4, texto: '4 ★' },
    { valor: 3, texto: '3 ★' },
    { valor: 2, texto: '2 ★' },
    { valor: 1, texto: '1 ★' }
  ];

  readonly visibles = computed(() => (this.resenas.datos() ?? []).filter((r) => !this.filtro() || r.calificacion === this.filtro()));

  constructor() {
    this.resenas.cargar();
  }

  confirmarEliminar(): void {
    const r = this.eliminar();
    if (!r) return;
    this.guardando.set(true);
    this.admin.eliminarResena(r.idResena!).subscribe({
      next: () => {
        this.guardando.set(false);
        this.eliminar.set(null);
        this.app.avisar('exito', 'La reseña se eliminó');
        this.resenas.cargar();
      },
      error: (e) => {
        this.guardando.set(false);
        this.eliminar.set(null);
        this.app.avisar('error', aErrorApi(e).mensaje);
      }
    });
  }
}
