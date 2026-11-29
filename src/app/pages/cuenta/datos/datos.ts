import { Component, effect, inject, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CuentaService } from '../../../servicios/cuenta.service';
import { SesionService } from '../../../servicios/sesion.service';
import { EstadoAppService } from '../../../core/estado-app.service';
import { Recurso, aErrorApi } from '../../../core/errores';
import { Validar, limpiar } from '../../../core/validadores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { CarritoService } from '../../../servicios/carrito.service';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { CampoDirective, ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';

@Component({
  selector: 'app-datos',
  imports: [ReactiveFormsModule, IconoComponent, ModalComponent, CargandoComponent, ErrorCargaComponent, ErrorCampoComponent, CampoDirective],
  templateUrl: './datos.html',
  styleUrl: './datos.css'
})
export default class Datos {
  private readonly cuenta = inject(CuentaService);
  protected readonly sesion = inject(SesionService);
  private readonly app = inject(EstadoAppService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly router = inject(Router);
  private readonly carrito = inject(CarritoService);

  readonly hoy = new Date().toISOString().slice(0, 10);
  readonly perfil = new Recurso(() => this.cuenta.perfil());
  readonly guardandoDatos = signal(false);
  readonly errorDatos = signal<string | null>(null);
  readonly guardandoClave = signal(false);
  readonly errorClave = signal<string | null>(null);
  readonly eliminarAbierto = signal(false);
  readonly eliminando = signal(false);
  readonly errorEliminar = signal<string | null>(null);

  readonly datos = this.fb.group({
    nombre: ['', [Validar.obligatorio('Escribe tu nombre'), Validar.nombre(60)]],
    apellidos: ['', [Validar.obligatorio('Escribe tus apellidos'), Validar.nombre(80)]],
    email: ['', [Validar.obligatorio('Escribe tu correo'), Validar.email()]],
    telefono: ['', [Validar.telefono()]],
    fechaNacimiento: ['', [Validar.fechaNacimiento()]]
  });

  readonly clave = this.fb.group({
    actual: ['', [Validar.obligatorio('Escribe tu contraseña actual'), Validar.contrasenaIngresada()]],
    nueva: ['', [Validar.obligatorio('Escribe la nueva contraseña'), Validar.contrasenaNueva()]],
    confirmar: ['', [Validar.obligatorio('Confirma la nueva contraseña')]]
  }, { validators: [Validar.coinciden('nueva', 'confirmar')] });

  readonly eliminar = this.fb.group({
    contrasena: ['', [Validar.obligatorio('Escribe tu contraseña'), Validar.contrasenaIngresada()]],
    confirmacion: ['', [Validar.obligatorio('Escribe ELIMINAR'), Validar.palabra('ELIMINAR')]]
  });

  constructor() {
    this.perfil.cargar();
    effect(() => {
      const u = this.perfil.datos();
      if (u) {
        untracked(() => this.datos.reset({ nombre: u.nombre, apellidos: u.apellidos, email: u.email, telefono: u.telefono ?? '', fechaNacimiento: u.fechaNacimiento ?? '' }));
      }
    });
  }

  guardarDatos(): void {
    this.datos.markAllAsTouched();
    if (this.datos.invalid) {
      this.errorDatos.set('Revisa los campos marcados en rojo.');
      return;
    }
    const v = this.datos.getRawValue();
    this.guardandoDatos.set(true);
    this.errorDatos.set(null);
    this.cuenta.actualizarPerfil({
      nombre: v.nombre.trim(),
      apellidos: v.apellidos.trim(),
      email: v.email.trim(),
      telefono: limpiar(v.telefono),
      fechaNacimiento: limpiar(v.fechaNacimiento)
    }).subscribe({
      next: (u) => {
        this.guardandoDatos.set(false);
        this.sesion.establecer(u);
        this.datos.markAsPristine();
        this.app.avisar('exito', 'Tus datos se guardaron');
      },
      error: (e) => {
        this.guardandoDatos.set(false);
        this.errorDatos.set(aErrorApi(e).mensaje);
      }
    });
  }

  cambiarClave(): void {
    this.clave.markAllAsTouched();
    if (this.clave.invalid) return;
    const v = this.clave.getRawValue();
    if (v.actual === v.nueva) {
      this.errorClave.set('La nueva contraseña debe ser diferente a la actual');
      return;
    }
    this.guardandoClave.set(true);
    this.errorClave.set(null);
    this.cuenta.cambiarContrasena(v.actual, v.nueva).subscribe({
      next: (r) => {
        this.guardandoClave.set(false);
        this.clave.reset();
        this.app.avisar('exito', r.mensaje);
      },
      error: (e) => {
        this.guardandoClave.set(false);
        this.errorClave.set(aErrorApi(e).mensaje);
      }
    });
  }

  abrirEliminar(): void {
    this.eliminar.reset();
    this.errorEliminar.set(null);
    this.eliminarAbierto.set(true);
  }

  confirmarEliminar(): void {
    this.eliminar.markAllAsTouched();
    if (this.eliminar.invalid) return;
    const v = this.eliminar.getRawValue();
    this.eliminando.set(true);
    this.errorEliminar.set(null);
    this.cuenta.eliminarCuenta(v.contrasena, v.confirmacion.trim()).subscribe({
      next: (r) => {
        this.eliminando.set(false);
        this.eliminarAbierto.set(false);
        this.sesion.limpiar();
        this.carrito.vaciar();
        this.app.avisar('info', r.mensaje);
        this.router.navigate(['/']);
      },
      error: (e) => {
        this.eliminando.set(false);
        this.errorEliminar.set(aErrorApi(e).mensaje);
        this.eliminar.controls.contrasena.reset();
      }
    });
  }
}
