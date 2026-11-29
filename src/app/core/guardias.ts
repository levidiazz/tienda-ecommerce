import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { SesionService } from '../servicios/sesion.service';

export const sesionGuard: CanActivateFn = (_ruta, estado) => {
  const router = inject(Router);
  return inject(SesionService).verificar().pipe(
    map((usuario) => usuario ? true : router.createUrlTree(['/cuenta/iniciar-sesion'], { queryParams: { volver: estado.url } }))
  );
};

export const personalGuard: CanActivateFn = (_ruta, estado) => {
  const router = inject(Router);
  const sesion = inject(SesionService);
  return sesion.verificar().pipe(
    map((usuario) => {
      if (!usuario) return router.createUrlTree(['/cuenta/iniciar-sesion'], { queryParams: { volver: estado.url } });
      return sesion.esPersonal() ? true : router.createUrlTree(['/sin-permiso']);
    })
  );
};

export const invitadoGuard: CanActivateFn = () => {
  const router = inject(Router);
  const sesion = inject(SesionService);
  return sesion.verificar().pipe(
    map((usuario) => (usuario ? router.createUrlTree([sesion.esPersonal() ? '/admin' : '/cuenta']) : true))
  );
};
