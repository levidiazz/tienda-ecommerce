import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Direccion, ESTADOS_MEXICO } from '../../core/modelos';
import { Validar, limpiar } from '../../core/validadores';
import { aErrorApi } from '../../core/errores';
import { CuentaService } from '../../servicios/cuenta.service';
import { CampoDirective, ErrorCampoComponent } from '../error-campo/error-campo.component';
import { IconoComponent } from '../icono/icono.component';

@Component({
  selector: 'formulario-direccion',
  imports: [ReactiveFormsModule, ErrorCampoComponent, CampoDirective, IconoComponent],
  templateUrl: './formulario-direccion.html'
})
export class FormularioDireccion implements OnInit {
  private readonly cuenta = inject(CuentaService);
  private readonly fb = inject(FormBuilder).nonNullable;

  direccion = input<Direccion | null>(null);
  guardada = output<Direccion>();
  cancelar = output<void>();

  readonly estados = ESTADOS_MEXICO;
  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);

  readonly formulario = this.fb.group({
    calle: ['', [Validar.obligatorio(), Validar.direccion(3, 100)]],
    numero: ['', [Validar.obligatorio(), Validar.numeroExterior()]],
    colonia: ['', [Validar.obligatorio(), Validar.direccion(3, 80)]],
    codigoPostal: ['', [Validar.obligatorio(), Validar.codigoPostal()]],
    ciudad: ['', [Validar.obligatorio(), Validar.lugar(80)]],
    estado: ['', [Validar.obligatorio('Elige un estado')]],
    referencias: ['', [Validar.direccion(3, 200)]],
    esPrincipal: [false]
  });

  ngOnInit(): void {
    const d = this.direccion();
    if (d) {
      this.formulario.patchValue({ ...d, referencias: d.referencias ?? '', esPrincipal: !!d.esPrincipal });
    }
  }

  guardar(): void {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) {
      this.error.set('Revisa los campos marcados en rojo.');
      return;
    }
    const v = this.formulario.getRawValue();
    const datos: Direccion = {
      calle: v.calle.trim(),
      numero: v.numero.trim(),
      colonia: v.colonia.trim(),
      codigoPostal: v.codigoPostal.trim(),
      ciudad: v.ciudad.trim(),
      estado: v.estado,
      referencias: limpiar(v.referencias),
      esPrincipal: v.esPrincipal
    };
    const id = this.direccion()?.idDireccion;
    this.enviando.set(true);
    this.error.set(null);
    (id ? this.cuenta.editarDireccion(id, datos) : this.cuenta.crearDireccion(datos)).subscribe({
      next: (guardada) => {
        this.enviando.set(false);
        this.guardada.emit(guardada);
      },
      error: (e) => {
        this.enviando.set(false);
        this.error.set(aErrorApi(e).mensaje);
      }
    });
  }
}
