import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, catchError, concat, of, switchMap, toArray } from 'rxjs';
import { AdminService } from '../../../servicios/admin.service';
import { CatalogoService } from '../../../servicios/catalogo.service';
import { EstadoAppService } from '../../../core/estado-app.service';
import { IMAGEN_RESPALDO, Producto, Proveedor, TipoOpciones, Variante, precioFinal } from '../../../core/modelos';
import { Recurso, aErrorApi } from '../../../core/errores';
import { Validar, errorArchivoImagen, limpiar } from '../../../core/validadores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { EstadoVacioComponent } from '../../../shared/estado-vacio/estado-vacio.component';
import { CampoDirective, ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';
import { exportarCsv } from '../exportar';

type FormVariante = FormGroup<{
  idVariante: FormControl<number | null>;
  opcion: FormControl<string>;
  color: FormControl<string>;
  precioExtra: FormControl<string>;
  stock: FormControl<string>;
}>;

const CAMPO_OPCION: Record<string, 'talla' | 'capacidad' | 'presentacion'> = {
  talla: 'talla',
  numero: 'talla',
  capacidad: 'capacidad',
  presentacion: 'presentacion'
};

@Component({
  selector: 'app-admin-productos',
  imports: [CurrencyPipe, ReactiveFormsModule, IconoComponent, ModalComponent, CargandoComponent, ErrorCargaComponent, EstadoVacioComponent, ErrorCampoComponent, CampoDirective],
  templateUrl: './productos.component.html',
  styleUrls: ['../admin.css', './productos.component.css']
})
export class AdminProductosComponent {
  private readonly admin = inject(AdminService);
  private readonly app = inject(EstadoAppService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  q = input<string>();
  readonly respaldo = IMAGEN_RESPALDO;
  readonly busqueda = new FormControl('', { nonNullable: true, validators: [Validar.busqueda(60)] });
  readonly categoria = signal('');
  readonly estado = signal('');
  readonly productos = new Recurso(() => this.admin.productos({ q: this.q(), categoria: this.categoria() ? Number(this.categoria()) : undefined }));
  readonly categorias = toSignal(inject(CatalogoService).categorias().pipe(catchError(() => of([]))), { initialValue: [] });
  readonly proveedores = signal<Proveedor[]>([]);
  private proveedoresCargados = false;

  /** Los proveedores solo se usan en el formulario: se piden la primera vez que se abre. */
  private cargarProveedores(): void {
    if (this.proveedoresCargados) return;
    this.proveedoresCargados = true;
    this.admin.proveedores().pipe(catchError(() => {
      this.proveedoresCargados = false;
      return of([]);
    })).subscribe((lista) => this.proveedores.set(lista));
  }

  readonly modal = signal<'nuevo' | 'editar' | null>(null);
  readonly editando = signal<Producto | null>(null);
  readonly eliminar = signal<Producto | null>(null);
  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);
  readonly subiendo = signal(false);
  readonly errorImagen = signal<string | null>(null);
  private eliminadas: number[] = [];

  readonly formulario = this.fb.group({
    sku: ['', [Validar.obligatorio('Escribe el SKU'), Validar.sku()]],
    nombre: ['', [Validar.obligatorio('Escribe el nombre'), Validar.texto(3, 120)]],
    descripcion: ['', [Validar.textoLargo(2000)]],
    idProveedor: ['', [Validar.obligatorio('Elige un proveedor')]],
    subcategorias: this.fb.control<number[]>([], [Validar.alMenosUno('Elige al menos una subcategoría')]),
    tipoOpciones: this.fb.control<TipoOpciones>('ninguna'),
    precio: ['', [Validar.obligatorio('Escribe el precio'), Validar.dinero(0.01, 99999999.99)]],
    precioOferta: ['', [Validar.dinero(0.01, 99999999.99)]],
    stock: ['0', [Validar.entero(0, 100000)]],
    imagenUrl: ['', [Validar.imagen()]],
    requiereEnvio: [true],
    soloMayores: [false],
    activo: [true],
    variantes: this.fb.array<FormVariante>([])
  }, { validators: [Validar.menorQue('precioOferta', 'precio', 'El precio de oferta debe ser menor al precio normal')] });

  private readonly imagenActual = toSignal(this.formulario.controls.imagenUrl.valueChanges, { initialValue: '' });
  readonly vistaPrevia = computed(() => {
    const url = (this.imagenActual() ?? '').trim();
    return url && !Validar.imagen()(this.formulario.controls.imagenUrl) ? url : null;
  });

  readonly tipo = toSignal(this.formulario.controls.tipoOpciones.valueChanges, { initialValue: 'ninguna' as TipoOpciones });
  readonly etiquetaOpcion = computed(() => ({ talla: 'Talla', numero: 'Número', capacidad: 'Capacidad', presentacion: 'Presentación', ninguna: '' })[this.tipo()]);

  readonly visibles = computed(() => {
    const e = this.estado();
    return (this.productos.datos() ?? []).filter((p) => {
      if (e === 'activo') return p.activo !== false && (p.stockTotal ?? 0) > 0;
      if (e === 'agotado') return p.activo !== false && (p.stockTotal ?? 0) <= 0;
      if (e === 'inactivo') return p.activo === false;
      return true;
    });
  });

  constructor() {
    effect(() => {
      const q = this.q();
      this.categoria();
      untracked(() => {
        this.busqueda.setValue(q ?? '');
        this.productos.cargar();
      });
    });
    effect(() => {
      const tipo = this.tipo();
      untracked(() => {
        const stock = this.formulario.controls.stock;
        if (tipo === 'ninguna') {
          stock.enable({ emitEvent: false });
        } else {
          stock.setValue('0', { emitEvent: false });
          stock.disable({ emitEvent: false });
          if (this.modal() === 'nuevo' && this.variantes.length === 0) this.agregarVariante();
        }
      });
    });
  }

  get variantes(): FormArray<FormVariante> {
    return this.formulario.controls.variantes;
  }

  precio(p: Producto): number {
    return precioFinal(p);
  }

  buscar(): void {
    this.busqueda.markAsTouched();
    if (this.busqueda.invalid) return;
    this.router.navigate([], { queryParams: { q: this.busqueda.value.trim() || null } });
  }

  private filaVariante(v?: Variante): FormVariante {
    const campo = CAMPO_OPCION[this.tipo()] ?? 'talla';
    return this.fb.group({
      idVariante: this.fb.control<number | null>(v?.idVariante ?? null),
      opcion: [v?.[campo] ?? '', [Validar.obligatorio('Obligatorio'), Validar.opcionVariante(20)]],
      color: [v?.color ?? '', [Validar.catalogo(30)]],
      precioExtra: [v?.precioExtra != null ? String(v.precioExtra) : '0', [Validar.dinero(0, 99999.99)]],
      stock: [String(v?.stock ?? 0), [Validar.obligatorio('Obligatorio'), Validar.entero(0, 100000)]]
    }) as FormVariante;
  }

  agregarVariante(): void {
    if (this.variantes.length >= 50) return;
    this.variantes.push(this.filaVariante());
  }

  quitarVariante(i: number): void {
    const id = this.variantes.at(i).controls.idVariante.value;
    if (id) this.eliminadas.push(id);
    this.variantes.removeAt(i);
  }

  elegirImagen(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    if (!archivo) return;
    const problema = errorArchivoImagen(archivo);
    if (problema) {
      this.errorImagen.set(problema);
      return;
    }
    this.errorImagen.set(null);
    this.subiendo.set(true);
    this.admin.subirImagen(archivo).subscribe({
      next: (imagen) => {
        this.subiendo.set(false);
        const control = this.formulario.controls.imagenUrl;
        control.setValue(imagen.url);
        control.markAsTouched();
        this.app.avisar('exito', 'La imagen se subió; guarda el producto para usarla');
      },
      error: (e) => {
        this.subiendo.set(false);
        this.errorImagen.set(aErrorApi(e).mensaje);
      }
    });
  }

  abrirNuevo(): void {
    this.cargarProveedores();
    this.eliminadas = [];
    this.editando.set(null);
    this.variantes.clear();
    this.formulario.reset();
    this.formulario.controls.sku.enable();
    this.formulario.controls.tipoOpciones.enable();
    this.error.set(null);
    this.errorImagen.set(null);
    this.modal.set('nuevo');
  }

  abrirEditar(p: Producto): void {
    this.cargarProveedores();
    this.eliminadas = [];
    this.error.set(null);
    this.errorImagen.set(null);
    this.modal.set('editar');
    this.editando.set(p);
    this.admin.producto(p.sku).subscribe({
      next: (completo) => {
        this.editando.set(completo);
        this.variantes.clear();
        this.formulario.reset({
          sku: completo.sku,
          nombre: completo.nombre,
          descripcion: completo.descripcion ?? '',
          idProveedor: String(completo.idProveedor ?? ''),
          subcategorias: completo.subcategorias ?? [],
          tipoOpciones: completo.tipoOpciones,
          precio: String(completo.precio),
          precioOferta: completo.precioOferta != null ? String(completo.precioOferta) : '',
          stock: String(completo.stock ?? 0),
          imagenUrl: completo.imagenUrl ?? '',
          requiereEnvio: completo.requiereEnvio !== false,
          soloMayores: !!completo.soloMayores,
          activo: completo.activo !== false
        });
        for (const v of (completo.variantes ?? []).filter((x) => x.activo !== false)) this.variantes.push(this.filaVariante(v));
        this.formulario.controls.sku.disable();
        if ((completo.variantes ?? []).length) this.formulario.controls.tipoOpciones.disable();
        else this.formulario.controls.tipoOpciones.enable();
      },
      error: (e) => this.error.set(aErrorApi(e).mensaje)
    });
  }

  alternarSubcategoria(id: number, marcada: boolean): void {
    const control = this.formulario.controls.subcategorias;
    const actual = new Set(control.value);
    if (marcada) actual.add(id);
    else actual.delete(id);
    control.setValue([...actual]);
    control.markAsTouched();
  }

  private datosProducto(): Producto {
    const v = this.formulario.getRawValue();
    return {
      sku: v.sku.trim().toUpperCase(),
      nombre: v.nombre.trim(),
      descripcion: limpiar(v.descripcion),
      idProveedor: Number(v.idProveedor),
      subcategorias: v.subcategorias,
      tipoOpciones: v.tipoOpciones,
      precio: Number(v.precio),
      precioOferta: v.precioOferta.trim() ? Number(v.precioOferta) : undefined,
      stock: v.tipoOpciones === 'ninguna' ? Number(v.stock || 0) : 0,
      imagenUrl: limpiar(v.imagenUrl),
      requiereEnvio: v.requiereEnvio,
      soloMayores: v.soloMayores,
      activo: v.activo
    };
  }

  private datosVariante(fila: FormVariante): Variante {
    const v = fila.getRawValue();
    const campo = CAMPO_OPCION[this.formulario.getRawValue().tipoOpciones] ?? 'talla';
    return { [campo]: v.opcion.trim(), color: limpiar(v.color), precioExtra: Number(v.precioExtra || 0), stock: Number(v.stock) };
  }

  guardar(): void {
    this.formulario.markAllAsTouched();
    const tipo = this.formulario.getRawValue().tipoOpciones;
    if (tipo !== 'ninguna' && this.variantes.length === 0) {
      this.error.set(`Un producto por ${this.etiquetaOpcion().toLowerCase()} necesita al menos una variante.`);
      return;
    }
    if (this.formulario.invalid) {
      this.error.set('Revisa los campos marcados en rojo.');
      return;
    }
    const producto = this.datosProducto();
    this.guardando.set(true);
    this.error.set(null);
    let peticion: Observable<unknown>;
    if (this.modal() === 'nuevo') {
      producto.variantes = tipo === 'ninguna' ? [] : this.variantes.controls.map((f) => this.datosVariante(f));
      peticion = this.admin.crearProducto(producto);
    } else {
      const sku = this.editando()!.sku;
      const cambios: Observable<unknown>[] = [
        ...this.eliminadas.map((id) => this.admin.desactivarVariante(sku, id)),
        ...this.variantes.controls.filter((f) => !f.value.idVariante || f.dirty).map((f) =>
          f.value.idVariante ? this.admin.editarVariante(sku, f.value.idVariante, this.datosVariante(f)) : this.admin.agregarVariante(sku, this.datosVariante(f)))
      ];
      peticion = this.admin.editarProducto(sku, producto).pipe(switchMap(() => (cambios.length ? concat(...cambios).pipe(toArray()) : of(null))));
    }
    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.modal.set(null);
        this.app.avisar('exito', this.editando() ? 'El producto se actualizó' : 'El producto se creó');
        this.productos.cargar();
      },
      error: (e: unknown) => {
        this.guardando.set(false);
        this.error.set(aErrorApi(e).mensaje);
      }
    });
  }

  confirmarEliminar(): void {
    const p = this.eliminar();
    if (!p) return;
    this.guardando.set(true);
    this.admin.desactivarProducto(p.sku).subscribe({
      next: () => {
        this.guardando.set(false);
        this.eliminar.set(null);
        this.app.avisar('exito', `${p.nombre} se desactivó`);
        this.productos.cargar();
      },
      error: (e) => {
        this.guardando.set(false);
        this.eliminar.set(null);
        this.app.avisar('error', aErrorApi(e).mensaje);
      }
    });
  }

  exportar(): void {
    exportarCsv('productos', ['SKU', 'Nombre', 'Categorías', 'Proveedor', 'Precio', 'Precio oferta', 'Stock', 'Activo'],
      this.visibles().map((p) => [p.sku, p.nombre, (p.categorias ?? []).join(' / '), p.proveedor ?? '', p.precio, p.precioOferta ?? '', p.stockTotal ?? 0, p.activo === false ? 'No' : 'Sí']));
  }
}
