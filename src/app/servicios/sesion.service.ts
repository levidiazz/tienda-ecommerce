import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Mensaje, Usuario } from '../core/modelos';

@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/auth`;
  private verificacion?: Observable<Usuario | null>;

  readonly usuario = signal<Usuario | null>(null);
  readonly verificada = signal(false);
  readonly esPersonal = computed(() => ['administrador', 'empleado'].includes(this.usuario()?.rol ?? ''));
  readonly esAdministrador = computed(() => this.usuario()?.rol === 'administrador');
  readonly nombreCompleto = computed(() => {
    const u = this.usuario();
    return u ? `${u.nombre} ${u.apellidos}` : '';
  });

  verificar(): Observable<Usuario | null> {
    if (this.verificada()) {
      return of(this.usuario());
    }
    this.verificacion ??= this.http.get<Usuario>(`${this.url}/sesion`).pipe(
      catchError(() => of(null)),
      tap((usuario) => {
        this.usuario.set(usuario);
        this.verificada.set(true);
        this.verificacion = undefined;
      }),
      shareReplay(1)
    );
    return this.verificacion;
  }

  iniciar(email: string, contrasena: string): Observable<Usuario> {
    return this.http.post<Usuario>(`${this.url}/login`, { email, contrasena }).pipe(tap((u) => this.establecer(u)));
  }

  registrar(datos: Usuario): Observable<Usuario> {
    return this.http.post<Usuario>(`${this.url}/registro`, datos).pipe(tap((u) => this.establecer(u)));
  }

  cerrar(): Observable<void> {
    return this.http.post<void>(`${this.url}/logout`, {}).pipe(
      catchError(() => of(undefined)),
      map(() => this.limpiar())
    );
  }

  recuperar(email: string): Observable<Mensaje> {
    return this.http.post<Mensaje>(`${this.url}/recuperar`, { email });
  }

  restablecer(token: string, contrasena: string): Observable<Mensaje> {
    return this.http.post<Mensaje>(`${this.url}/restablecer`, { token, contrasena });
  }

  establecer(usuario: Usuario): void {
    this.usuario.set(usuario);
    this.verificada.set(true);
  }

  limpiar(): void {
    this.usuario.set(null);
    this.verificada.set(true);
  }
}
