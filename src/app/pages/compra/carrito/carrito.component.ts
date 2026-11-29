import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin, of, catchError } from 'rxjs';
import { CarritoService, ArticuloCarrito, MAXIMO_POR_ARTICULO } from '../../../servicios/carrito.service';
import { CatalogoService } from '../../../servicios/catalogo.service';
import { EstadoAppService } from '../../../core/estado-app.service';
import { IMAGEN_RESPALDO, precioFinal } from '../../../core/modelos';
import { IconoComponent } from '../../../shared/icono/icono.component';
import { MigasComponent } from '../../../shared/migas/migas.component';
import { ResumenPedidoComponent } from '../../../shared/resumen-pedido/resumen-pedido.component';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { EstadoVacioComponent } from '../../../shared/estado-vacio/estado-vacio.component';

@Component({
  selector: 'app-carrito',
  imports: [RouterLink, CurrencyPipe, IconoComponent, MigasComponent, ResumenPedidoComponent, ModalComponent, EstadoVacioComponent],
  templateUrl: './carrito.component.html',
  styleUrl: './carrito.component.css'
})
export class CarritoComponent {
  protected readonly carrito = inject(CarritoService);
  private readonly catalogo = inject(CatalogoService);
  private readonly app = inject(EstadoAppService);

  readonly migas = [{ texto: 'Inicio', ruta: '/' }, { texto: 'Carrito' }];
  readonly respaldo = IMAGEN_RESPALDO;
  readonly quitar = signal<ArticuloCarrito | null>(null);
  readonly errores = signal<Record<string, string>>({});
  readonly actualizando = signal(false);

  limite(a: ArticuloCarrito): number {
    return Math.min(MAXIMO_POR_ARTICULO, a.disponible);
  }

  cambiar(a: ArticuloCarrito, valor: string): void {
    const clave = this.carrito.clave(a);
    const limpio = valor.trim();
    const error = /^\d+$/.test(limpio) ? this.carrito.cambiarCantidad(clave, Number(limpio)) : 'Escribe un número entero';
    this.errores.update((e) => {
      const copia = { ...e };
      if (error) copia[clave] = error;
      else delete copia[clave];
      return copia;
    });
  }

  confirmarQuitar(): void {
    const a = this.quitar();
    if (a) {
      this.carrito.quitar(this.carrito.clave(a));
      this.app.avisar('info', `${a.nombre} se quitó del carrito`);
    }
    this.quitar.set(null);
  }

  actualizar(): void {
    const skus = [...new Set(this.carrito.articulos().map((a) => a.sku))];
    if (!skus.length) return;
    this.actualizando.set(true);
    forkJoin(skus.map((sku) => this.catalogo.producto(sku).pipe(catchError(() => of(null))))).subscribe({
      next: (productos) => {
        const lista: ArticuloCarrito[] = [];
        let quitados = 0;
        for (const a of this.carrito.articulos()) {
          const p = productos.find((x) => x?.sku === a.sku);
          const variante = p?.variantes?.find((v) => v.idVariante === a.idVariante);
          const disponible = a.idVariante ? variante?.stock ?? 0 : p?.stockTotal ?? 0;
          if (!p || p.activo === false || disponible <= 0 || (a.idVariante && variante?.activo === false)) {
            quitados++;
            continue;
          }
          lista.push({ ...a, precio: precioFinal(p) + (variante?.precioExtra ?? 0), disponible, cantidad: Math.min(a.cantidad, disponible, MAXIMO_POR_ARTICULO) });
        }
        this.carrito.articulos.set(lista);
        this.actualizando.set(false);
        this.errores.set({});
        this.app.avisar('info', quitados ? `Precios actualizados. Quitamos ${quitados} producto(s) que ya no están disponibles.` : 'Precios y existencias actualizados');
      },
      error: () => this.actualizando.set(false)
    });
  }

  hayErrores(): boolean {
    return Object.keys(this.errores()).length > 0;
  }
}
