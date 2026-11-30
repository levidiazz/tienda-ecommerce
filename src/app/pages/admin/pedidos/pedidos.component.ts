import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { AdminService } from '../../../servicios/admin.service';
import { EstadoAppService } from '../../../core/estado-app.service';
import { ESTADOS_PEDIDO, EstadoPedido, IMAGEN_RESPALDO, Pedido } from '../../../core/modelos';
import { Recurso, aErrorApi } from '../../../core/errores';
import { Validar, limpiar } from '../../../core/validadores';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { LogoComponent } from '../../../shared/logo/logo.component';
import { CodigosRegaloComponent } from '../../../shared/codigos-regalo/codigos-regalo.component';
import { CargandoComponent } from '../../../shared/cargando/cargando.component';
import { ErrorCargaComponent } from '../../../shared/error-carga/error-carga.component';
import { EstadoVacioComponent } from '../../../shared/estado-vacio/estado-vacio.component';
import { CampoDirective, ErrorCampoComponent } from '../../../shared/error-campo/error-campo.component';
import { exportarCsv } from '../exportar';

const TRANSICIONES: Record<EstadoPedido, EstadoPedido[]> = {
  pendiente: ['cancelado'],
  pagado: ['enviado', 'cancelado'],
  enviado: ['entregado'],
  entregado: [],
  cancelado: []
};

@Component({
  selector: 'app-admin-pedidos',
  imports: [CurrencyPipe, DatePipe, ReactiveFormsModule, IconoComponent, ModalComponent, LogoComponent, CodigosRegaloComponent, CargandoComponent, ErrorCargaComponent, EstadoVacioComponent, ErrorCampoComponent, CampoDirective],
  templateUrl: './pedidos.component.html',
  styleUrls: ['../admin.css', './pedidos.component.css']
})
export class AdminPedidosComponent {
  private readonly admin = inject(AdminService);
  private readonly app = inject(EstadoAppService);
  private readonly fb = inject(FormBuilder).nonNullable;

  ver = input<string>();
  readonly estados = ESTADOS_PEDIDO;
  readonly respaldo = IMAGEN_RESPALDO;
  readonly estadoFiltro = signal<EstadoPedido | ''>('');
  readonly pedidos = new Recurso(() => this.admin.pedidos(this.estadoFiltro() || undefined));
  readonly filtros: { valor: EstadoPedido | ''; texto: string }[] = [
    { valor: '', texto: 'Todos' },
    { valor: 'pendiente', texto: 'Pendiente' },
    { valor: 'pagado', texto: 'Pagado' },
    { valor: 'enviado', texto: 'Enviado' },
    { valor: 'entregado', texto: 'Entregado' },
    { valor: 'cancelado', texto: 'Cancelado' }
  ];

  readonly busqueda = this.fb.group({
    q: ['', [Validar.busqueda(60, true)]],
    desde: [''],
    hasta: ['']
  }, { validators: [Validar.rango('desde', 'hasta', 'La fecha inicial no puede ser posterior a la final')] });
  private readonly valoresBusqueda = toSignal(this.busqueda.valueChanges, { initialValue: this.busqueda.getRawValue() });

  readonly detalle = new Recurso(() => this.admin.pedido(this.seleccionado()!));
  readonly seleccionado = signal<number | null>(null);
  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);

  readonly cambio = this.fb.group({
    estado: ['', [Validar.obligatorio('Elige el nuevo estado')]],
    paqueteria: [''],
    numeroGuia: ['']
  });
  private readonly estadoElegido = toSignal(this.cambio.controls.estado.valueChanges, { initialValue: '' });

  readonly visibles = computed(() => {
    const v = this.valoresBusqueda();
    if (this.busqueda.invalid) return this.pedidos.datos() ?? [];
    const q = (v.q ?? '').trim().toLowerCase();
    return (this.pedidos.datos() ?? []).filter((p) => {
      const fecha = p.fechaPedido.slice(0, 10);
      if (v.desde && fecha < v.desde) return false;
      if (v.hasta && fecha > v.hasta) return false;
      return !q || String(p.idPedido).includes(q.replace('#', '')) || (p.cliente ?? '').toLowerCase().includes(q) || (p.email ?? '').toLowerCase().includes(q);
    });
  });

  readonly opciones = computed(() => TRANSICIONES[this.detalle.datos()?.estado ?? 'entregado']);

  constructor() {
    effect(() => {
      this.estadoFiltro();
      untracked(() => this.pedidos.cargar());
    });
    effect(() => {
      const id = Number(this.ver());
      if (Number.isInteger(id) && id > 0) untracked(() => this.abrir(id));
    });
    effect(() => {
      const enviado = this.estadoElegido() === 'enviado';
      untracked(() => {
        const c = this.cambio.controls;
        c.paqueteria.setValidators(enviado ? [Validar.obligatorio('Escribe la paquetería'), Validar.texto(2, 40)] : [Validar.texto(2, 40)]);
        c.numeroGuia.setValidators(enviado ? [Validar.obligatorio('Escribe el número de guía'), Validar.guia()] : [Validar.guia()]);
        c.paqueteria.updateValueAndValidity();
        c.numeroGuia.updateValueAndValidity();
      });
    });
  }

  abrir(id: number): void {
    this.seleccionado.set(id);
    this.error.set(null);
    this.cambio.reset({ estado: '', paqueteria: '', numeroGuia: '' });
    this.detalle.cargar();
  }

  cerrar(): void {
    this.seleccionado.set(null);
  }

  guardar(): void {
    this.cambio.markAllAsTouched();
    if (this.cambio.invalid) return;
    const v = this.cambio.getRawValue();
    this.guardando.set(true);
    this.error.set(null);
    this.admin.cambiarEstadoPedido(this.seleccionado()!, { estado: v.estado as EstadoPedido, paqueteria: limpiar(v.paqueteria), numeroGuia: limpiar(v.numeroGuia) }).subscribe({
      next: (p) => {
        this.guardando.set(false);
        this.detalle.actualizar(p);
        this.cambio.reset({ estado: '', paqueteria: '', numeroGuia: '' });
        this.app.avisar('exito', `El pedido #${p.idPedido} ahora está ${ESTADOS_PEDIDO[p.estado].toLowerCase()}`);
        this.pedidos.cargar();
      },
      error: (e) => {
        this.guardando.set(false);
        this.error.set(aErrorApi(e).mensaje);
      }
    });
  }

  imprimir(): void {
    const cuerpo = document.body;
    const terminar = () => {
      cuerpo.classList.remove('imprimiendo-ventana');
      window.removeEventListener('afterprint', terminar);
    };
    cuerpo.classList.add('imprimiendo-ventana');
    window.addEventListener('afterprint', terminar);
    window.print();
  }

  exportar(): void {
    exportarCsv('pedidos', ['Pedido', 'Cliente', 'Correo', 'Fecha', 'Artículos', 'Pago', 'Estado', 'Total'],
      this.visibles().map((p: Pedido) => [p.idPedido, p.cliente ?? '', p.email ?? '', p.fechaPedido.slice(0, 10), p.totalArticulos ?? 0, p.metodoPago ?? '', ESTADOS_PEDIDO[p.estado], p.total]));
  }
}
