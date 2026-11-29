import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription } from 'rxjs';

export interface ErrorApi {
  estado: number;
  mensaje: string;
}

export function aErrorApi(error: unknown): ErrorApi {
  if (error instanceof HttpErrorResponse) {
    const cuerpo = error.error;
    const desdeServidor = cuerpo && typeof cuerpo === 'object' && typeof cuerpo.error === 'string' ? cuerpo.error : null;
    if (error.status === 0) {
      return { estado: 0, mensaje: 'No pudimos conectar con el servidor. Revisa tu conexión e intenta de nuevo.' };
    }
    if (desdeServidor) {
      return { estado: error.status, mensaje: desdeServidor };
    }
    if (error.status === 404) {
      return { estado: 404, mensaje: 'No encontramos lo que buscas.' };
    }
    if (error.status >= 500) {
      return { estado: error.status, mensaje: 'El servidor tuvo un problema. Intenta de nuevo en unos segundos.' };
    }
    return { estado: error.status, mensaje: 'No se pudo completar la operación.' };
  }
  return { estado: -1, mensaje: 'Ocurrió un error inesperado.' };
}

export type EstadoCarga = 'cargando' | 'listo' | 'error';

export class Recurso<T> {
  readonly datos = signal<T | null>(null);
  readonly estado = signal<EstadoCarga>('cargando');
  readonly error = signal<ErrorApi | null>(null);
  private readonly destruir = inject(DestroyRef);
  private suscripcion?: Subscription;

  constructor(private readonly fuente: () => Observable<T>) {}

  cargar(): void {
    this.suscripcion?.unsubscribe();
    this.estado.set('cargando');
    this.error.set(null);
    this.suscripcion = this.fuente().pipe(takeUntilDestroyed(this.destruir)).subscribe({
      next: (datos) => {
        this.datos.set(datos);
        this.estado.set('listo');
      },
      error: (e) => {
        this.error.set(aErrorApi(e));
        this.estado.set('error');
      }
    });
  }

  actualizar(datos: T): void {
    this.datos.set(datos);
    this.estado.set('listo');
  }
}
