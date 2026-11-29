import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AdminService } from '../../../servicios/admin.service';
import { SesionService } from '../../../servicios/sesion.service';
import { EstadoAppService } from '../../../core/estado-app.service';
import { ROLES, Usuario, iniciales } from '../../../core/modelos';
import { Recurso, aErrorApi } from '../../../core/errores';
import { Validar } from '../../../core/validadores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { EstadoVacioComponent } from '../../../shared/estado-vacio/estado-vacio.component';
import { CampoDirective, ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';

@Component({
  selector: 'app-admin-usuarios',
  imports: [DatePipe, ReactiveFormsModule, IconoComponent, ModalComponent, CargandoComponent, ErrorCargaComponent, EstadoVacioComponent, ErrorCampoComponent, CampoDirective],
  templateUrl: './usuarios.component.html',
  styleUrl: '../admin.css'
})
export class AdminUsuariosComponent {
  private readonly admin = inject(AdminService);
  protected readonly sesion = inject(SesionService);
  private readonly app = inject(EstadoAppService);

  readonly usuarios = new Recurso(() => this.admin.usuarios());
  readonly roles = ROLES;
  readonly q = signal('');
  readonly rol = signal('');
  readonly editando = signal<Usuario | null>(null);
  readonly bloquear = signal<Usuario | null>(null);
  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);

  readonly formulario = inject(FormBuilder).nonNullable.group({
    idRol: ['', [Validar.obligatorio('Elige un rol')]],
    activo: [true]
  });

  readonly visibles = computed(() => {
    const q = this.q().trim().toLowerCase();
    return (this.usuarios.datos() ?? []).filter((u) =>
      (!this.rol() || u.rol === this.rol()) &&
      (!q || `${u.nombre} ${u.apellidos}`.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)));
  });

  constructor() {
    this.usuarios.cargar();
  }

  iniciales(u: Usuario): string {
    return iniciales(`${u.nombre} ${u.apellidos}`);
  }

  textoRol(rol?: string): string {
    return ROLES.find((r) => r.nombre === rol)?.texto ?? rol ?? '';
  }

  esYo(u: Usuario): boolean {
    return u.idUsuario === this.sesion.usuario()?.idUsuario;
  }

  abrir(u: Usuario): void {
    this.formulario.reset({ idRol: String(u.idRol ?? ''), activo: u.activo !== false });
    this.error.set(null);
    this.editando.set(u);
  }

  guardar(): void {
    this.formulario.markAllAsTouched();
    const u = this.editando();
    if (this.formulario.invalid || !u) return;
    const v = this.formulario.getRawValue();
    this.enviar(u, { idRol: Number(v.idRol), activo: v.activo }, () => this.editando.set(null), (m) => this.error.set(m));
  }

  confirmarBloqueo(): void {
    const u = this.bloquear();
    if (!u) return;
    this.enviar(u, { activo: u.activo === false }, () => this.bloquear.set(null), (m) => {
      this.bloquear.set(null);
      this.app.avisar('error', m);
    });
  }

  private enviar(u: Usuario, cambio: { idRol?: number; activo?: boolean }, alTerminar: () => void, alFallar: (m: string) => void): void {
    this.guardando.set(true);
    this.error.set(null);
    this.admin.cambiarUsuario(u.idUsuario!, cambio).subscribe({
      next: (actualizado) => {
        this.guardando.set(false);
        alTerminar();
        this.app.avisar('exito', `${actualizado.nombre}: ${this.textoRol(actualizado.rol)} · ${actualizado.activo ? 'activo' : 'bloqueado'}`);
        this.usuarios.cargar();
      },
      error: (e) => {
        this.guardando.set(false);
        alFallar(aErrorApi(e).mensaje);
      }
    });
  }
}
