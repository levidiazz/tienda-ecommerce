import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Categoria, MetodoPago, Producto, Resena } from '../core/modelos';

const CLAVE_CATEGORIAS = 'tienda.categorias';
const VIGENCIA_CATEGORIAS = 5 * 60 * 1000;

export interface FiltroProductos {
  categoria?: number;
  subcategoria?: number;
  q?: string;
  ofertas?: boolean;
  orden?: 'precio_asc' | 'precio_desc' | 'recientes' | 'calificacion' | 'nombre';
}

export function parametros(filtro: object): HttpParams {
  let params = new HttpParams();
  for (const [clave, valor] of Object.entries(filtro)) {
    if (valor !== undefined && valor !== null && valor !== '' && valor !== false) {
      params = params.set(clave, String(valor));
    }
  }
  return params;
}

@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;
  private categoriasEnCache?: Observable<Categoria[]>;

  /** Categorías guardadas en este navegador si tienen menos de 5 minutos; no hace ninguna petición. */
  categoriasGuardadas(): Categoria[] | null {
    try {
      const guardado = JSON.parse(localStorage.getItem(CLAVE_CATEGORIAS) ?? 'null') as { fecha: number; lista: Categoria[] } | null;
      return guardado && Date.now() - guardado.fecha < VIGENCIA_CATEGORIAS ? guardado.lista : null;
    } catch {
      return null;
    }
  }

  categorias(): Observable<Categoria[]> {
    const guardadas = this.categoriasGuardadas();
    if (guardadas) return of(guardadas);
    this.categoriasEnCache ??= this.http.get<Categoria[]>(`${this.api}/categorias`).pipe(
      tap((lista) => {
        try {
          localStorage.setItem(CLAVE_CATEGORIAS, JSON.stringify({ fecha: Date.now(), lista }));
        } catch {
          /* sin almacenamiento: se queda solo en memoria */
        }
      }),
      shareReplay({ bufferSize: 1, refCount: false })
    );
    return this.categoriasEnCache;
  }

  olvidarCategorias(): void {
    this.categoriasEnCache = undefined;
    try {
      localStorage.removeItem(CLAVE_CATEGORIAS);
    } catch {
      /* nada que borrar */
    }
  }

  productos(filtro: FiltroProductos = {}): Observable<Producto[]> {
    return this.http.get<Producto[]>(`${this.api}/productos`, { params: parametros(filtro) });
  }

  producto(sku: string): Observable<Producto> {
    return this.http.get<Producto>(`${this.api}/productos/${encodeURIComponent(sku)}`);
  }

  resenas(sku: string): Observable<Resena[]> {
    return this.http.get<Resena[]>(`${this.api}/resenas`, { params: { sku } });
  }

  metodosPago(): Observable<MetodoPago[]> {
    return this.http.get<MetodoPago[]>(`${this.api}/metodos-pago`);
  }
}
