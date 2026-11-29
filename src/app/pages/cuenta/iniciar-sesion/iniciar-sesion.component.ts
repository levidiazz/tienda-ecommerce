import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SesionService } from '../../../servicios/sesion.service';
import { Validar } from '../../../core/validadores';
import { aErrorApi } from '../../../core/errores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { CampoDirective, ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';

@Component({
  selector: 'app-iniciar-sesion',
  imports: [RouterLink, ReactiveFormsModule, IconoComponent, ErrorCampoComponent, CampoDirective],
  templateUrl: './iniciar-sesion.component.html',
  styleUrl: '../acceso.css'
})
export class IniciarSesionComponent {
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);

  volver = input<string>();
  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);
  readonly verContrasena = signal(false);

  readonly formulario = inject(FormBuilder).nonNullable.group({
    email: ['', [Validar.obligatorio('Escribe tu correo'), Validar.email()]],
    contrasena: ['', [Validar.obligatorio('Escribe tu contraseña'), Validar.contrasenaIngresada()]]
  });

  entrar(): void {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) return;
    const { email, contrasena } = this.formulario.getRawValue();
    this.enviando.set(true);
    this.error.set(null);
    this.sesion.iniciar(email.trim(), contrasena).subscribe({
      next: () => {
        this.enviando.set(false);
        const destino = this.volver();
        if (destino && destino.startsWith('/') && !destino.startsWith('//')) {
          this.router.navigateByUrl(destino);
        } else {
          this.router.navigate([this.sesion.esPersonal() ? '/admin' : '/cuenta/pedidos']);
        }
      },
      error: (e) => {
        this.enviando.set(false);
        this.error.set(aErrorApi(e).mensaje);
        this.formulario.controls.contrasena.reset();
      }
    });
  }
}
