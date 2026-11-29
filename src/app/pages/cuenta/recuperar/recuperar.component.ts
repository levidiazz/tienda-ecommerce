import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SesionService } from '../../../servicios/sesion.service';
import { Validar } from '../../../core/validadores';
import { aErrorApi } from '../../../core/errores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { CampoDirective, ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';

@Component({
  selector: 'app-recuperar',
  imports: [RouterLink, ReactiveFormsModule, IconoComponent, ErrorCampoComponent, CampoDirective],
  templateUrl: './recuperar.component.html',
  styleUrl: '../acceso.css'
})
export class RecuperarComponent {
  private readonly sesion = inject(SesionService);
  readonly enviando = signal(false);
  readonly mensaje = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  readonly formulario = inject(FormBuilder).nonNullable.group({
    email: ['', [Validar.obligatorio('Escribe tu correo'), Validar.email()]]
  });

  enviar(): void {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) return;
    this.enviando.set(true);
    this.error.set(null);
    this.sesion.recuperar(this.formulario.getRawValue().email.trim()).subscribe({
      next: (r) => {
        this.enviando.set(false);
        this.mensaje.set(r.mensaje);
      },
      error: (e) => {
        this.enviando.set(false);
        this.error.set(aErrorApi(e).mensaje);
      }
    });
  }
}
