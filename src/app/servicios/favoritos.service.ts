import { HttpClient } from '@angular/common/http';
import { Injectable, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, shareReplay, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Producto } from '../core/modelos';
import { EstadoAppService } from '../core/estado-app.service';
import { aErrorApi } from '../core/errores';
import { SesionService } from './sesion.service';

@Injectable({ providedIn: 'root' })
export class FavoritosService {
  private readonly http = inject(HttpClient);
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  private readonly app = inject(EstadoAppService);
  private readonly url = `${environment.apiUrl}/favoritos`;

  readonly skus = signal<Set<string>>(new Set());
  private cargadosPara: number | null = null;
  private enCurso?: Observable<Producto[]>;

  constructor() {
    effect(() => {
      const id = this.sesion.usuario()?.idUsuario ?? null;
      if (id !== this.cargadosPara) {
        this.cargadosPara = null;
        this.enCurso = undefined;
        this.skus.set(new Set());
      }
    });
  }

  /** Carga los favoritos solo cuando una página muestra corazones, y una sola vez por sesión. */
  asegurar(): void {
    const usuario = this.sesion.usuario();
    if (!usuario || this.cargadosPara === usuario.idUsuario || this.enCurso) return;
    this.listar().subscribe({ error: () => this.skus.set(new Set()) });
  }

  listar(): Observable<Producto[]> {
    const id = this.sesion.usuario()?.idUsuario ?? null;
    this.enCurso ??= this.http.get<Producto[]>(this.url).pipe(
      tap((lista) => {
        this.skus.set(new Set(lista.map((p) => p.sku)));
        this.cargadosPara = id;
      }),
      finalize(() => (this.enCurso = undefined)),
      shareReplay({ bufferSize: 1, refCount: false })
    );
    return this.enCurso;
  }

  esFavorito(sku: string): boolean {
    return this.skus().has(sku);
  }

  alternar(sku: string): void {
    if (!this.sesion.usuario()) {
      this.router.navigate(['/cuenta/iniciar-sesion'], { queryParams: { volver: this.router.url } });
      return;
    }
    const quitar = this.esFavorito(sku);
    const peticion: Observable<unknown> = quitar ? this.http.delete<void>(`${this.url}/${encodeURIComponent(sku)}`) : this.http.post<Producto[]>(this.url, { sku });
    peticion.subscribe({
      next: () => {
        const nuevo = new Set(this.skus());
        if (quitar) nuevo.delete(sku);
        else nuevo.add(sku);
        this.skus.set(nuevo);
        this.app.avisar('exito', quitar ? 'Se quitó de tus favoritos' : 'Se guardó en tus favoritos');
      },
      error: (e: unknown) => this.app.avisar('error', aErrorApi(e).mensaje)
    });
  }
}
