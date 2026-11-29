import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, finalize, throwError, timer } from 'rxjs';
import { EstadoAppService } from './estado-app.service';
import { SesionService } from '../servicios/sesion.service';

const RUTAS_SIN_AVISO_SESION = ['/auth/sesion', '/auth/login', '/auth/registro'];

export const credencialesInterceptor: HttpInterceptorFn = (req, next) =>
  next(req.clone({ withCredentials: true }));

export const erroresInterceptor: HttpInterceptorFn = (req, next) => {
  const app = inject(EstadoAppService);
  const sesion = inject(SesionService);
  let lenta = false;
  const aviso = timer(4000).subscribe(() => {
    lenta = true;
    app.peticionLenta();
  });
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !RUTAS_SIN_AVISO_SESION.some((r) => req.url.includes(r)) && sesion.usuario()) {
        sesion.limpiar();
        app.sesionExpirada.set(true);
      }
      return throwError(() => error);
    }),
    finalize(() => {
      aviso.unsubscribe();
      if (lenta) {
        app.peticionLentaTermino();
      }
    })
  );
};
