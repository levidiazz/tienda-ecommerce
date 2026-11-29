import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { environment } from '../../environments/environment';
import { Categoria, MetodoPago, Producto, Resena } from '../core/modelos';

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

  categorias(): Observable<Categoria[]> {
    this.categoriasEnCache ??= this.http.get<Categoria[]>(`${this.api}/categorias`).pipe(shareReplay({ bufferSize: 1, refCount: false }));
    return this.categoriasEnCache;
  }

  olvidarCategorias(): void {
    this.categoriasEnCache = undefined;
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
