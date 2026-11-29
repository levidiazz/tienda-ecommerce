import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  CambioEstadoPedido, CambioUsuario, Categoria, Dashboard, EstadoPedido, Imagen, Pago, Pedido, Producto,
  Proveedor, Resena, Subcategoria, Usuario, Variante
} from '../core/modelos';
import { FiltroProductos, parametros } from './catalogo.service';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/admin`;

  dashboard(): Observable<Dashboard> {
    return this.http.get<Dashboard>(`${this.api}/dashboard`);
  }

  subirImagen(archivo: File): Observable<Imagen> {
    const datos = new FormData();
    datos.append('imagen', archivo);
    return this.http.post<Imagen>(`${this.api}/imagenes`, datos);
  }

  productos(filtro: FiltroProductos = {}): Observable<Producto[]> {
    return this.http.get<Producto[]>(`${this.api}/productos`, { params: parametros(filtro) });
  }

  producto(sku: string): Observable<Producto> {
    return this.http.get<Producto>(`${this.api}/productos/${encodeURIComponent(sku)}`);
  }

  crearProducto(datos: Producto): Observable<Producto> {
    return this.http.post<Producto>(`${this.api}/productos`, datos);
  }

  editarProducto(sku: string, datos: Producto): Observable<Producto> {
    return this.http.put<Producto>(`${this.api}/productos/${encodeURIComponent(sku)}`, datos);
  }

  desactivarProducto(sku: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/productos/${encodeURIComponent(sku)}`);
  }

  agregarVariante(sku: string, datos: Variante): Observable<Producto> {
    return this.http.post<Producto>(`${this.api}/productos/${encodeURIComponent(sku)}/variantes`, datos);
  }

  editarVariante(sku: string, id: number, datos: Variante): Observable<Producto> {
    return this.http.put<Producto>(`${this.api}/productos/${encodeURIComponent(sku)}/variantes/${id}`, datos);
  }

  desactivarVariante(sku: string, id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/productos/${encodeURIComponent(sku)}/variantes/${id}`);
  }

  categorias(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>(`${this.api}/categorias`);
  }

  crearCategoria(datos: Categoria): Observable<Categoria[]> {
    return this.http.post<Categoria[]>(`${this.api}/categorias`, datos);
  }

  editarCategoria(id: number, datos: Categoria): Observable<Categoria[]> {
    return this.http.put<Categoria[]>(`${this.api}/categorias/${id}`, datos);
  }

  eliminarCategoria(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/categorias/${id}`);
  }

  crearSubcategoria(datos: Subcategoria): Observable<Categoria[]> {
    return this.http.post<Categoria[]>(`${this.api}/subcategorias`, datos);
  }

  editarSubcategoria(id: number, datos: Subcategoria): Observable<Categoria[]> {
    return this.http.put<Categoria[]>(`${this.api}/subcategorias/${id}`, datos);
  }

  eliminarSubcategoria(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/subcategorias/${id}`);
  }

  proveedores(): Observable<Proveedor[]> {
    return this.http.get<Proveedor[]>(`${this.api}/proveedores`);
  }

  crearProveedor(datos: Proveedor): Observable<Proveedor> {
    return this.http.post<Proveedor>(`${this.api}/proveedores`, datos);
  }

  editarProveedor(id: number, datos: Proveedor): Observable<Proveedor> {
    return this.http.put<Proveedor>(`${this.api}/proveedores/${id}`, datos);
  }

  eliminarProveedor(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/proveedores/${id}`);
  }

  pedidos(estado?: EstadoPedido): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${this.api}/pedidos`, { params: parametros({ estado }) });
  }

  pedido(id: number): Observable<Pedido> {
    return this.http.get<Pedido>(`${this.api}/pedidos/${id}`);
  }

  cambiarEstadoPedido(id: number, cambio: CambioEstadoPedido): Observable<Pedido> {
    return this.http.patch<Pedido>(`${this.api}/pedidos/${id}`, cambio);
  }

  pagos(): Observable<Pago[]> {
    return this.http.get<Pago[]>(`${this.api}/pagos`);
  }

  usuarios(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(`${this.api}/usuarios`);
  }

  cambiarUsuario(id: number, cambio: CambioUsuario): Observable<Usuario> {
    return this.http.patch<Usuario>(`${this.api}/usuarios/${id}`, cambio);
  }

  resenas(): Observable<Resena[]> {
    return this.http.get<Resena[]>(`${this.api}/resenas`);
  }

  eliminarResena(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/resenas/${id}`);
  }
}
