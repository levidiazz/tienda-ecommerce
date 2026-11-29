import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SesionService } from '../../../servicios/sesion.service';
import { Validar } from '../../../core/validadores';
import { aErrorApi } from '../../../core/errores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { CampoDirective, ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';

@Component({
  selector: 'app-restablecer',
  imports: [RouterLink, ReactiveFormsModule, IconoComponent, ErrorCampoComponent, CampoDirective],
  template: `
    <div class="contenedor acceso">
      <section class="acceso__tarjeta" aria-labelledby="titulo-restablecer">
        <header>
          <h1 id="titulo-restablecer" class="titulo-1">Crea tu nueva contraseña</h1>
          <p class="texto-sec">El enlace es válido por 30 minutos y solo se puede usar una vez.</p>
        </header>
        @if (!tokenValido()) {
          <p class="aviso aviso-error" role="alert"><app-icono nombre="x-circulo" [tamano]="18" /> El enlace está incompleto. Pide uno nuevo.</p>
          <a routerLink="/cuenta/recuperar" class="btn btn-primario btn-bloque">Pedir otro enlace</a>
        } @else if (listo()) {
          <p class="aviso aviso-exito" role="status"><app-icono nombre="check-circulo" [tamano]="18" /> {{ listo() }}</p>
          <a routerLink="/cuenta/iniciar-sesion" class="btn btn-primario btn-bloque">Iniciar sesión</a>
        } @else {
          @if (error()) {
            <p class="aviso aviso-error" role="alert"><app-icono nombre="x-circulo" [tamano]="18" /> {{ error() }}</p>
          }
          <form class="formulario" [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
            <div class="campo" [appCampo]="formulario.controls.contrasena">
              <label for="nueva-clave">Nueva contraseña *</label>
              <input id="nueva-clave" type="password" formControlName="contrasena" autocomplete="new-password">
              <span class="ayuda">Mínimo 8 caracteres, con una mayúscula, una minúscula y un número</span>
              <app-error-campo [control]="formulario.controls.contrasena" />
            </div>
            <div class="campo" [appCampo]="formulario.controls.confirmar">
              <label for="nueva-clave2">Confirmar contraseña *</label>
              <input id="nueva-clave2" type="password" formControlName="confirmar" autocomplete="new-password">
              <app-error-campo [control]="formulario.controls.confirmar" />
            </div>
            <button type="submit" class="btn btn-primario btn-bloque" [disabled]="enviando()">Guardar contraseña</button>
          </form>
        }
      </section>
    </div>
  `,
  styleUrl: '../acceso.css'
})
export class RestablecerComponent {
  private readonly sesion = inject(SesionService);
  token = input<string>('');
  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);
  readonly listo = signal<string | null>(null);

  readonly formulario = inject(FormBuilder).nonNullable.group({
    contrasena: ['', [Validar.obligatorio('Crea una contraseña'), Validar.contrasenaNueva()]],
    confirmar: ['', [Validar.obligatorio('Confirma tu contraseña')]]
  }, { validators: [Validar.coinciden('contrasena', 'confirmar')] });

  tokenValido(): boolean {
    return /^[0-9a-f]{64}$/.test(this.token() ?? '');
  }

  guardar(): void {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) return;
    this.enviando.set(true);
    this.error.set(null);
    this.sesion.restablecer(this.token(), this.formulario.getRawValue().contrasena).subscribe({
      next: (r) => {
        this.enviando.set(false);
        this.listo.set(r.mensaje);
      },
      error: (e) => {
        this.enviando.set(false);
        this.error.set(aErrorApi(e).mensaje);
      }
    });
  }
}
