import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SesionService } from '../../../servicios/sesion.service';
import { Validar, limpiar } from '../../../core/validadores';
import { aErrorApi } from '../../../core/errores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { CampoDirective, ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';

@Component({
  selector: 'app-registro',
  imports: [RouterLink, ReactiveFormsModule, IconoComponent, ErrorCampoComponent, CampoDirective],
  templateUrl: './registro.component.html',
  styleUrl: '../acceso.css'
})
export class RegistroComponent {
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);

  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);
  readonly hoy = new Date().toISOString().slice(0, 10);

  readonly formulario = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validar.obligatorio('Escribe tu nombre'), Validar.nombre(60)]],
    apellidos: ['', [Validar.obligatorio('Escribe tus apellidos'), Validar.nombre(80)]],
    email: ['', [Validar.obligatorio('Escribe tu correo'), Validar.email()]],
    telefono: ['', [Validar.telefono()]],
    fechaNacimiento: ['', [Validar.obligatorio('Escribe tu fecha de nacimiento'), Validar.fechaNacimiento()]],
    contrasena: ['', [Validar.obligatorio('Crea una contraseña'), Validar.contrasenaNueva()]],
    confirmar: ['', [Validar.obligatorio('Confirma tu contraseña')]],
    terminos: [false, [Validar.obligatorio('Debes aceptar los términos para crear tu cuenta')]]
  }, { validators: [Validar.coinciden('contrasena', 'confirmar')] });

  crear(): void {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) {
      this.error.set('Revisa los campos marcados en rojo.');
      return;
    }
    const v = this.formulario.getRawValue();
    this.enviando.set(true);
    this.error.set(null);
    this.sesion.registrar({
      nombre: v.nombre.trim(),
      apellidos: v.apellidos.trim(),
      email: v.email.trim(),
      telefono: limpiar(v.telefono),
      fechaNacimiento: v.fechaNacimiento,
      contrasena: v.contrasena
    }).subscribe({
      next: () => {
        this.enviando.set(false);
        this.router.navigate(['/cuenta/pedidos']);
      },
      error: (e) => {
        this.enviando.set(false);
        this.error.set(aErrorApi(e).mensaje);
      }
    });
  }
}
