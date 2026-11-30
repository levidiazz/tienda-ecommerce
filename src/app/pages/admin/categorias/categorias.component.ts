import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { AdminService } from '../../../servicios/admin.service';
import { CatalogoService } from '../../../servicios/catalogo.service';
import { EstadoAppService } from '../../../core/estado-app.service';
import { Categoria, Subcategoria } from '../../../core/modelos';
import { Recurso, aErrorApi } from '../../../core/errores';
import { Validar, limpiar } from '../../../core/validadores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { CampoDirective, ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';

interface Eliminacion {
  tipo: 'categoria' | 'subcategoria';
  id: number;
  nombre: string;
}

@Component({
  selector: 'app-admin-categorias',
  imports: [ReactiveFormsModule, IconoComponent, ModalComponent, CargandoComponent, ErrorCargaComponent, ErrorCampoComponent, CampoDirective],
  templateUrl: './categorias.component.html',
  styleUrls: ['../admin.css', './categorias.component.css']
})
export class AdminCategoriasComponent {
  private readonly admin = inject(AdminService);
  private readonly catalogo = inject(CatalogoService);
  private readonly app = inject(EstadoAppService);

  readonly categorias = new Recurso(() => this.admin.categorias());
  readonly modal = signal<{ categoria?: Categoria; subcategoria?: Subcategoria } | null>(null);
  readonly eliminar = signal<Eliminacion | null>(null);
  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);

  readonly formulario = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validar.obligatorio('Escribe el nombre'), Validar.catalogo(60)]],
    padre: [''],
    descripcion: ['', [Validar.texto(1, 200)]]
  });

  constructor() {
    this.categorias.cargar();
  }

  nueva(padre?: Categoria): void {
    this.formulario.reset({ nombre: '', padre: padre ? String(padre.idCategoria) : '', descripcion: '' });
    this.formulario.controls.padre.enable();
    this.error.set(null);
    this.modal.set({});
  }

  editarCategoria(c: Categoria): void {
    this.formulario.reset({ nombre: c.nombre, padre: '', descripcion: c.descripcion ?? '' });
    this.formulario.controls.padre.disable();
    this.error.set(null);
    this.modal.set({ categoria: c });
  }

  editarSubcategoria(s: Subcategoria): void {
    this.formulario.reset({ nombre: s.nombre, padre: String(s.idCategoria), descripcion: s.descripcion ?? '' });
    this.formulario.controls.padre.enable();
    this.error.set(null);
    this.modal.set({ subcategoria: s });
  }

  guardar(): void {
    this.formulario.markAllAsTouched();
    const objetivo = this.modal();
    if (!objetivo) return;
    const v = this.formulario.getRawValue();
    if (objetivo.subcategoria && !v.padre) {
      this.error.set('Una subcategoría necesita una categoría padre.');
      return;
    }
    if (this.formulario.invalid) return;
    const nombre = v.nombre.trim();
    const descripcion = limpiar(v.descripcion);
    let peticion: Observable<unknown>;
    if (objetivo.categoria) {
      peticion = this.admin.editarCategoria(objetivo.categoria.idCategoria!, { nombre, descripcion });
    } else if (objetivo.subcategoria) {
      peticion = this.admin.editarSubcategoria(objetivo.subcategoria.idSubcategoria!, { idCategoria: Number(v.padre), nombre, descripcion });
    } else if (v.padre) {
      peticion = this.admin.crearSubcategoria({ idCategoria: Number(v.padre), nombre, descripcion });
    } else {
      peticion = this.admin.crearCategoria({ nombre, descripcion });
    }
    this.guardando.set(true);
    this.error.set(null);
    peticion.subscribe({
      next: () => this.listo('Los cambios se guardaron'),
      error: (e: unknown) => {
        this.guardando.set(false);
        this.error.set(aErrorApi(e).mensaje);
      }
    });
  }

  confirmarEliminar(): void {
    const e = this.eliminar();
    if (!e) return;
    this.guardando.set(true);
    (e.tipo === 'categoria' ? this.admin.eliminarCategoria(e.id) : this.admin.eliminarSubcategoria(e.id)).subscribe({
      next: () => {
        this.eliminar.set(null);
        this.listo(`${e.nombre} se eliminó`);
      },
      error: (err) => {
        this.guardando.set(false);
        this.eliminar.set(null);
        this.app.avisar('error', aErrorApi(err).mensaje);
      }
    });
  }

  private listo(mensaje: string): void {
    this.guardando.set(false);
    this.modal.set(null);
    this.catalogo.olvidarCategorias();
    this.app.avisar('exito', mensaje);
    this.categorias.cargar();
  }
}
