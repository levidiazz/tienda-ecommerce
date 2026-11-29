import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CatalogoService } from '../../../servicios/catalogo.service';
import { CuentaService } from '../../../servicios/cuenta.service';
import { SesionService } from '../../../servicios/sesion.service';
import { EstadoAppService } from '../../../core/estado-app.service';
import { IMAGEN_RESPALDO, Miga, iniciales, precioFinal } from '../../../core/modelos';
import { Recurso, aErrorApi } from '../../../core/errores';
import { Validar, limpiar } from '../../../core/validadores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { EstrellasComponent } from '../../../shared/estrellas/estrellas.component';
import { MigasComponent } from '../../../shared/migas/migas.component';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { EstadoVacioComponent } from '../../../shared/estado-vacio/estado-vacio.component';
import { CampoDirective, ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';

@Component({
  selector: 'app-resenas-producto',
  imports: [RouterLink, CurrencyPipe, DatePipe, ReactiveFormsModule, IconoComponent, EstrellasComponent, MigasComponent, ModalComponent, CargandoComponent, ErrorCargaComponent, EstadoVacioComponent, ErrorCampoComponent, CampoDirective],
  templateUrl: './resenas-producto.component.html',
  styleUrl: './resenas-producto.component.css'
})
export class ResenasProductoComponent {
  private readonly catalogo = inject(CatalogoService);
  private readonly cuenta = inject(CuentaService);
  private readonly sesion = inject(SesionService);
  private readonly app = inject(EstadoAppService);
  private readonly router = inject(Router);

  sku = input<string>('');
  formularioAbierto = signal(false);
  filtro = signal(0);
  orden = signal<'recientes' | 'mejores'>('recientes');
  enviando = signal(false);
  errorEnvio = signal<string | null>(null);
  readonly respaldo = IMAGEN_RESPALDO;
  readonly calificaciones = [5, 4, 3, 2, 1];

  readonly datos = new Recurso(() => forkJoin({ producto: this.catalogo.producto(this.sku()), resenas: this.catalogo.resenas(this.sku().toUpperCase()) }));
  producto = computed(() => this.datos.datos()?.producto ?? null);
  resenas = computed(() => this.datos.datos()?.resenas ?? []);
  precio = computed(() => (this.producto() ? precioFinal(this.producto()!) : 0));

  readonly formulario = inject(FormBuilder).nonNullable.group({
    calificacion: [0, [Validar.calificacion()]],
    comentario: ['', [Validar.textoLargo(500)]]
  });

  promedio = computed(() => {
    const lista = this.resenas();
    return lista.length ? lista.reduce((s, r) => s + r.calificacion, 0) / lista.length : 0;
  });

  distribucion = computed(() => this.calificaciones.map((estrellas) => ({ estrellas, cantidad: this.resenas().filter((r) => r.calificacion === estrellas).length })));

  visibles = computed(() => {
    const f = this.filtro();
    const lista = this.resenas().filter((r) => !f || r.calificacion === f);
    return [...lista].sort((a, b) => (this.orden() === 'mejores' ? b.calificacion - a.calificacion : (b.fecha ?? '').localeCompare(a.fecha ?? '')));
  });

  migas = computed<Miga[]>(() => {
    const p = this.producto();
    return [{ texto: 'Inicio', ruta: '/' }, { texto: p?.nombre ?? 'Producto', ruta: `/producto/${this.sku()}` }, { texto: 'Reseñas' }];
  });

  constructor() {
    effect(() => {
      this.sku();
      untracked(() => this.datos.cargar());
    });
  }

  iniciales(nombre?: string): string {
    return iniciales(nombre ?? '?');
  }

  abrirFormulario(): void {
    if (!this.sesion.usuario()) {
      this.router.navigate(['/cuenta/iniciar-sesion'], { queryParams: { volver: this.router.url } });
      return;
    }
    this.formulario.reset({ calificacion: 0, comentario: '' });
    this.errorEnvio.set(null);
    this.formularioAbierto.set(true);
  }

  publicar(): void {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) return;
    const v = this.formulario.getRawValue();
    this.enviando.set(true);
    this.errorEnvio.set(null);
    this.cuenta.crearResena({ sku: this.producto()!.sku, calificacion: v.calificacion, comentario: limpiar(v.comentario) }).subscribe({
      next: () => {
        this.enviando.set(false);
        this.formularioAbierto.set(false);
        this.app.avisar('exito', 'Gracias, tu reseña se publicó');
        this.datos.cargar();
      },
      error: (e) => {
        this.enviando.set(false);
        this.errorEnvio.set(aErrorApi(e).mensaje);
      }
    });
  }
}
