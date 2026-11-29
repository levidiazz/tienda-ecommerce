import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AdminService } from '../../../servicios/admin.service';
import { EstadoAppService } from '../../../core/estado-app.service';
import { Proveedor } from '../../../core/modelos';
import { Recurso, aErrorApi } from '../../../core/errores';
import { Validar, limpiar } from '../../../core/validadores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { EstadoVacioComponent } from '../../../shared/estado-vacio/estado-vacio.component';
import { CampoDirective, ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';
import { exportarCsv } from '../exportar';

@Component({
  selector: 'app-admin-proveedores',
  imports: [ReactiveFormsModule, IconoComponent, ModalComponent, CargandoComponent, ErrorCargaComponent, EstadoVacioComponent, ErrorCampoComponent, CampoDirective],
  templateUrl: './proveedores.component.html',
  styleUrl: '../admin.css'
})
export class AdminProveedoresComponent {
  private readonly admin = inject(AdminService);
  private readonly app = inject(EstadoAppService);

  readonly proveedores = new Recurso(() => this.admin.proveedores());
  readonly filtro = signal('');
  readonly modal = signal<'nuevo' | Proveedor | null>(null);
  readonly eliminar = signal<Proveedor | null>(null);
  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);

  readonly formulario = inject(FormBuilder).nonNullable.group({
    razonSocial: ['', [Validar.obligatorio('Escribe la razón social'), Validar.texto(3, 120)]],
    rfc: ['', [Validar.obligatorio('Escribe el RFC'), Validar.rfc()]],
    contacto: ['', [Validar.nombre(80)]],
    email: ['', [Validar.email()]],
    telefono: ['', [Validar.telefono()]]
  });

  readonly visibles = computed(() => {
    const q = this.filtro().trim().toLowerCase();
    return (this.proveedores.datos() ?? []).filter((p) => !q || [p.razonSocial, p.rfc, p.contacto, p.email].some((x) => (x ?? '').toLowerCase().includes(q)));
  });

  constructor() {
    this.proveedores.cargar();
  }

  abrir(p?: Proveedor): void {
    this.formulario.reset({ razonSocial: p?.razonSocial ?? '', rfc: p?.rfc ?? '', contacto: p?.contacto ?? '', email: p?.email ?? '', telefono: p?.telefono ?? '' });
    this.error.set(null);
    this.modal.set(p ?? 'nuevo');
  }

  guardar(): void {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) return;
    const v = this.formulario.getRawValue();
    const datos: Proveedor = { razonSocial: v.razonSocial.trim(), rfc: v.rfc.trim().toUpperCase(), contacto: limpiar(v.contacto), email: limpiar(v.email), telefono: limpiar(v.telefono) };
    const actual = this.modal();
    this.guardando.set(true);
    this.error.set(null);
    (actual && actual !== 'nuevo' ? this.admin.editarProveedor(actual.idProveedor!, datos) : this.admin.crearProveedor(datos)).subscribe({
      next: () => {
        this.guardando.set(false);
        this.modal.set(null);
        this.app.avisar('exito', 'El proveedor se guardó');
        this.proveedores.cargar();
      },
      error: (e) => {
        this.guardando.set(false);
        this.error.set(aErrorApi(e).mensaje);
      }
    });
  }

  confirmarEliminar(): void {
    const p = this.eliminar();
    if (!p) return;
    this.guardando.set(true);
    this.admin.eliminarProveedor(p.idProveedor!).subscribe({
      next: () => {
        this.guardando.set(false);
        this.eliminar.set(null);
        this.app.avisar('exito', `${p.razonSocial} se eliminó`);
        this.proveedores.cargar();
      },
      error: (e) => {
        this.guardando.set(false);
        this.eliminar.set(null);
        this.app.avisar('error', aErrorApi(e).mensaje);
      }
    });
  }

  exportar(): void {
    exportarCsv('proveedores', ['Razón social', 'RFC', 'Contacto', 'Correo', 'Teléfono', 'Productos'],
      this.visibles().map((p) => [p.razonSocial, p.rfc, p.contacto ?? '', p.email ?? '', p.telefono ?? '', p.totalProductos ?? 0]));
  }
}
