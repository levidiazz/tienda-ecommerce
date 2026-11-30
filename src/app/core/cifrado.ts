import { HttpBackend, HttpClient, HttpErrorResponse, HttpEvent, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, firstValueFrom, from, map, switchMap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';

/**
 * Cifrado de las peticiones a la API.
 * 1. Se pide la clave pública RSA del servidor (una vez).
 * 2. Se genera una clave AES-256 para esta pestaña y se cifra con RSA-OAEP; viaja en el encabezado X-Cifrado.
 * 3. Los cuerpos JSON viajan como { iv, datos } cifrados con AES-GCM, de ida y de regreso.
 */
interface ClaveServidor {
  id: string;
  clave: string;
}

interface Sobre {
  iv: string;
  datos: string;
}

interface Sesion {
  aes: CryptoKey;
  encabezado: string;
}

const ENCABEZADO = 'X-Cifrado';
const RUTA_CLAVE = '/seguridad/clave';

function aBase64(bytes: ArrayBuffer | Uint8Array): string {
  const arreglo = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let texto = '';
  for (let i = 0; i < arreglo.length; i += 0x8000) {
    texto += String.fromCharCode(...arreglo.subarray(i, i + 0x8000));
  }
  return btoa(texto);
}

function deBase64(texto: string): Uint8Array {
  const binario = atob(texto);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

function esSobre(valor: unknown): valor is Sobre {
  return !!valor && typeof valor === 'object' && typeof (valor as Sobre).iv === 'string' && typeof (valor as Sobre).datos === 'string';
}

@Injectable({ providedIn: 'root' })
export class CifradoService {
  private readonly http = new HttpClient(inject(HttpBackend));
  private sesion: Promise<Sesion> | null = null;

  preparar(): Promise<Sesion> {
    this.sesion ??= this.crearSesion().catch((e) => {
      this.sesion = null;
      throw e;
    });
    return this.sesion;
  }

  reiniciar(): void {
    this.sesion = null;
  }

  private async crearSesion(): Promise<Sesion> {
    const servidor = await firstValueFrom(this.http.get<ClaveServidor>(`${environment.apiUrl}${RUTA_CLAVE}`));
    const publica = await crypto.subtle.importKey('spki', deBase64(servidor.clave), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
    const aes = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const cruda = await crypto.subtle.exportKey('raw', aes);
    const envuelta = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, publica, cruda);
    return { aes, encabezado: `${servidor.id}.${aBase64(envuelta)}` };
  }

  async cifrar(aes: CryptoKey, cuerpo: unknown): Promise<Sobre> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const datos = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, new TextEncoder().encode(JSON.stringify(cuerpo)));
    return { iv: aBase64(iv), datos: aBase64(datos) };
  }

  async descifrar(aes: CryptoKey, sobre: Sobre): Promise<unknown> {
    const texto = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deBase64(sobre.iv) }, aes, deBase64(sobre.datos));
    return JSON.parse(new TextDecoder().decode(texto));
  }
}

function esCuerpoJson(cuerpo: unknown): boolean {
  return cuerpo !== null && cuerpo !== undefined && !(cuerpo instanceof FormData) && !(cuerpo instanceof Blob) && !(cuerpo instanceof ArrayBuffer);
}

function enviarCifrado(req: HttpRequest<unknown>, next: (r: HttpRequest<unknown>) => Observable<HttpEvent<unknown>>, cifrado: CifradoService, reintento: boolean): Observable<HttpEvent<unknown>> {
  return from(cifrado.preparar()).pipe(
    switchMap(async (sesion) => {
      const cuerpo = esCuerpoJson(req.body) ? await cifrado.cifrar(sesion.aes, req.body) : req.body;
      return { sesion, peticion: req.clone({ body: cuerpo, setHeaders: { [ENCABEZADO]: sesion.encabezado } }) };
    }),
    switchMap(({ sesion, peticion }) =>
      next(peticion).pipe(
        switchMap((evento) =>
          evento instanceof HttpResponse && esSobre(evento.body)
            ? from(cifrado.descifrar(sesion.aes, evento.body)).pipe(map((body) => evento.clone({ body })))
            : [evento]
        ),
        catchError((error: unknown) => {
          if (!(error instanceof HttpErrorResponse)) return throwError(() => error);
          if (error.status === 412 && !reintento) {
            cifrado.reiniciar();
            return enviarCifrado(req, next, cifrado, true);
          }
          if (!esSobre(error.error)) return throwError(() => error);
          return from(cifrado.descifrar(sesion.aes, error.error)).pipe(
            switchMap((cuerpo) => throwError(() => new HttpErrorResponse({ error: cuerpo, headers: error.headers, status: error.status, statusText: error.statusText, url: error.url ?? undefined })))
          );
        })
      )
    )
  );
}

export const cifradoInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl) || req.url.endsWith(RUTA_CLAVE) || !globalThis.crypto?.subtle) {
    return next(req);
  }
  return enviarCifrado(req, next, inject(CifradoService), false);
};
