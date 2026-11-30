import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Direccion, Mensaje, NuevoPedido, Pago, Pedido, Resena, SolicitudPago, TarjetaRegalo, Usuario } from '../core/modelos';

@Injectable({ providedIn: 'root' })
export class CuentaService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  perfil(): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.api}/perfil`);
  }

  actualizarPerfil(datos: Usuario): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.api}/perfil`, datos);
  }

  cambiarContrasena(actual: string, nueva: string): Observable<Mensaje> {
    return this.http.put<Mensaje>(`${this.api}/perfil/contrasena`, { actual, nueva });
  }

  eliminarCuenta(contrasena: string, confirmacion: string): Observable<Mensaje> {
    return this.http.delete<Mensaje>(`${this.api}/perfil`, { body: { contrasena, confirmacion } });
  }

  direcciones(): Observable<Direccion[]> {
    return this.http.get<Direccion[]>(`${this.api}/direcciones`);
  }

  crearDireccion(datos: Direccion): Observable<Direccion> {
    return this.http.post<Direccion>(`${this.api}/direcciones`, datos);
  }

  editarDireccion(id: number, datos: Direccion): Observable<Direccion> {
    return this.http.put<Direccion>(`${this.api}/direcciones/${id}`, datos);
  }

  hacerPrincipal(id: number): Observable<Direccion[]> {
    return this.http.patch<Direccion[]>(`${this.api}/direcciones/${id}/principal`, {});
  }

  eliminarDireccion(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/direcciones/${id}`);
  }

  pedidos(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${this.api}/pedidos`);
  }

  pedido(id: number): Observable<Pedido> {
    return this.http.get<Pedido>(`${this.api}/pedidos/${id}`);
  }

  crearPedido(datos: NuevoPedido): Observable<Pedido> {
    return this.http.post<Pedido>(`${this.api}/pedidos`, datos);
  }

  tarjetaRegalo(codigo: string): Observable<TarjetaRegalo> {
    return this.http.post<TarjetaRegalo>(`${this.api}/tarjetas-regalo/consulta`, { codigoRegalo: codigo });
  }

  pagar(idPedido: number, datos: SolicitudPago): Observable<Pago> {
    return this.http.post<Pago>(`${this.api}/pedidos/${idPedido}/pago`, datos);
  }

  cancelarPedido(idPedido: number): Observable<Pedido> {
    return this.http.patch<Pedido>(`${this.api}/pedidos/${idPedido}/cancelar`, {});
  }

  misResenas(): Observable<Resena[]> {
    return this.http.get<Resena[]>(`${this.api}/resenas/mias`);
  }

  crearResena(datos: Resena): Observable<Resena> {
    return this.http.post<Resena>(`${this.api}/resenas`, datos);
  }

  editarResena(id: number, datos: Pick<Resena, 'calificacion' | 'comentario'>): Observable<Mensaje> {
    return this.http.put<Mensaje>(`${this.api}/resenas/${id}`, datos);
  }

  eliminarResena(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/resenas/${id}`);
  }
}
