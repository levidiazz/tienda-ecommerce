import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, forkJoin } from 'rxjs';
import { CuentaService } from '../../../servicios/cuenta.service';
import { EstadoAppService } from '../../../core/estado-app.service';
import { IMAGEN_RESPALDO, Resena } from '../../../core/modelos';
import { Recurso, aErrorApi } from '../../../core/errores';
import { Validar, limpiar } from '../../../core/validadores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { EstrellasComponent } from '../../../shared/estrellas/estrellas.component';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { EstadoVacioComponent } from '../../../shared/estado-vacio/estado-vacio.component';
import { CampoDirective, ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';

interface Pendiente {
  sku: string;
  nombre: string;
  imagenUrl?: string;
  fecha: string;
}

@Component({
  selector: 'app-mis-resenas',
  imports: [RouterLink, DatePipe, ReactiveFormsModule, IconoComponent, EstrellasComponent, ModalComponent, CargandoComponent, ErrorCargaComponent, EstadoVacioComponent, ErrorCampoComponent, CampoDirective],
  templateUrl: './resenas.html',
  styleUrl: './resenas.css'
})
export default class MisResenasComponent {
  private readonly cuenta = inject(CuentaService);
  private readonly app = inject(EstadoAppService);

  pestana = signal<'pendientes' | 'publicadas'>('pendientes');
  readonly datos = new Recurso(() => forkJoin({ resenas: this.cuenta.misResenas(), pedidos: this.cuenta.pedidos() }));
  readonly respaldo = IMAGEN_RESPALDO;
  readonly calificaciones = [5, 4, 3, 2, 1];
  readonly editando = signal<{ resena?: Resena; pendiente?: Pendiente } | null>(null);
  readonly eliminar = signal<Resena | null>(null);
  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);

  readonly formulario = inject(FormBuilder).nonNullable.group({
    calificacion: [0, [Validar.calificacion()]],
    comentario: ['', [Validar.textoLargo(500)]]
  });

  publicadas = computed(() => this.datos.datos()?.resenas ?? []);

  imagenes = computed(() => {
    const mapa = new Map<string, string | undefined>();
    for (const p of this.datos.datos()?.pedidos ?? []) for (const d of p.detalles ?? []) mapa.set(d.sku, d.imagenUrl);
    return mapa;
  });

  pendientes = computed<Pendiente[]>(() => {
    const opinados = new Set(this.publicadas().map((r) => r.sku));
    const vistos = new Map<string, Pendiente>();
    for (const p of this.datos.datos()?.pedidos ?? []) {
      if (p.estado !== 'entregado') continue;
      for (const d of p.detalles ?? []) {
        if (!opinados.has(d.sku) && !vistos.has(d.sku)) {
          vistos.set(d.sku, { sku: d.sku, nombre: d.nombre ?? d.sku, imagenUrl: d.imagenUrl, fecha: p.fechaPedido });
        }
      }
    }
    return [...vistos.values()];
  });

  constructor() {
    this.datos.cargar();
  }

  abrir(objetivo: { resena?: Resena; pendiente?: Pendiente }): void {
    this.formulario.reset({ calificacion: objetivo.resena?.calificacion ?? 0, comentario: objetivo.resena?.comentario ?? '' });
    this.error.set(null);
    this.editando.set(objetivo);
  }

  guardar(): void {
    this.formulario.markAllAsTouched();
    const objetivo = this.editando();
    if (this.formulario.invalid || !objetivo) return;
    const v = this.formulario.getRawValue();
    const datos = { calificacion: v.calificacion, comentario: limpiar(v.comentario) };
    const peticion: Observable<unknown> = objetivo.resena
      ? this.cuenta.editarResena(objetivo.resena.idResena!, datos)
      : this.cuenta.crearResena({ sku: objetivo.pendiente!.sku, ...datos });
    this.enviando.set(true);
    this.error.set(null);
    peticion.subscribe({
      next: () => {
        this.enviando.set(false);
        this.editando.set(null);
        this.app.avisar('exito', objetivo.resena ? 'Tu reseña se actualizó' : 'Gracias, tu reseña se publicó');
        this.datos.cargar();
      },
      error: (e: unknown) => {
        this.enviando.set(false);
        this.error.set(aErrorApi(e).mensaje);
      }
    });
  }

  confirmarEliminar(): void {
    const r = this.eliminar();
    if (!r) return;
    this.enviando.set(true);
    this.cuenta.eliminarResena(r.idResena!).subscribe({
      next: () => {
        this.enviando.set(false);
        this.eliminar.set(null);
        this.app.avisar('exito', 'La reseña se eliminó');
        this.datos.cargar();
      },
      error: (e) => {
        this.enviando.set(false);
        this.eliminar.set(null);
        this.app.avisar('error', aErrorApi(e).mensaje);
      }
    });
  }
}
