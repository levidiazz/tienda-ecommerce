import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

const PERSONA = /^\p{L}+( \p{L}+)*$/u;
const DIRECCION = /^[\p{L}0-9][\p{L}0-9 .,#]*$/u;
const COMERCIAL = /^[\p{L}0-9][\p{L}0-9 .,$%&()/+-]*$/u;
const TEXTO_LARGO = /^[\p{L}0-9 \n.,;:¿?¡!()"'%$&/+-]*$/u;
const BUSQUEDA = /^[\p{L}0-9][\p{L}0-9 .-]*$/u;
const BUSQUEDA_CORREO = /^[\p{L}0-9][\p{L}0-9 .@_+-]*$/u;
const PUNTUACION_SEGUIDA = /[.,#$%&/+;:¿?¡!"'-]{2,}|\(\(|\)\)|\(\)/;
const MISMO_CARACTER = /(.)\1{3,}/u;
const ALGUNA_LETRA = /\p{L}/u;
const VOCAL = /[aeiouyáéíóúü]/i;
const REPETIDAS = /(\p{L})\1\1/iu;
const CONSONANTES = /[b-df-hj-np-tv-xzñ]{5,}/i;
const EMAIL = /^[a-z0-9]+([._%+-][a-z0-9]+)*@[a-z0-9]+(-[a-z0-9]+)*(\.[a-z0-9]+(-[a-z0-9]+)*)*\.[a-z]{2,}$/;
const TELEFONO = /^[2-9][0-9]{9}$/;
const CODIGO_POSTAL = /^[0-9]{5}$/;
const SKU = /^[A-Z0-9]+(-[A-Z0-9]+)*$/;
const RFC = /^[A-ZÑ&]{3,4}[0-9]{2}(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])[A-Z0-9]{3}$/;
const NUMERO_EXTERIOR = /^(S\/N|[0-9]{1,5}( ?[A-Z])?)$/;
const GUIA = /^(?=.*[0-9])[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/;
const IMAGEN = /^(img\/[a-z0-9][a-z0-9-]*\.(jpg|jpeg|png|webp)|api\/imagenes\/[1-9][0-9]{0,8}|https:\/\/[^\s<>"']{1,240})$/;
const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'];
const TAMANO_IMAGEN = 2 * 1024 * 1024;
const OPCION_VARIANTE = /^[\p{L}0-9]+([ .][\p{L}0-9]+)*$/u;
const TARJETA = /^[0-9]{13,19}$/;
const VENCIMIENTO = /^(0[1-9]|1[0-2])\/[0-9]{2}$/;
const CVV = /^[0-9]{3,4}$/;
const PAYPAL = /^[A-Z0-9-]{8,40}$/;
const CODIGO_REGALO = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{16}$/;
const FILAS_TECLADO = ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm', 'abcdefghijklmnopqrstuvwxyz'];

function deTeclado(palabra: string): boolean {
  const p = palabra.toLowerCase();
  return FILAS_TECLADO.some((fila) => {
    for (let i = 0; i + 4 <= fila.length; i++) {
      const tramo = fila.slice(i, i + 4);
      if (p.includes(tramo) || p.includes([...tramo].reverse().join(''))) return true;
    }
    return false;
  });
}

export function nombreInvalido(nombre: string): string | null {
  if (!PERSONA.test(nombre)) return 'Solo letras y un espacio entre palabras, sin números ni signos';
  const palabras = nombre.split(' ');
  if (palabras.length > 6) return 'Demasiadas palabras';
  for (const palabra of palabras) {
    const minuscula = palabra.toLowerCase();
    if (palabra.length === 1 && minuscula !== 'y' && minuscula !== 'e') return 'Escribe las palabras completas, sin letras sueltas';
    if ((palabra.length >= 3 && !VOCAL.test(palabra)) || REPETIDAS.test(palabra) || CONSONANTES.test(palabra) || deTeclado(palabra)) {
      return `"${palabra}" no parece un nombre`;
    }
  }
  return null;
}

export function textoInvalido(v: string, permitido: RegExp, formato: string): string | null {
  if (!permitido.test(v) || PUNTUACION_SEGUIDA.test(v) || MISMO_CARACTER.test(v) || !ALGUNA_LETRA.test(v)) return formato;
  return null;
}

function vacio(valor: unknown): boolean {
  return valor === null || valor === undefined || (typeof valor === 'string' && valor.trim() === '');
}

function error(clave: string, mensaje: string): ValidationErrors {
  return { [clave]: mensaje };
}

function texto(c: AbstractControl): string {
  return String(c.value ?? '').trim().replace(/[ \t]+/g, ' ');
}

function conReglas(minimo: number, maximo: number, permitido: RegExp, formato: string): ValidatorFn {
  return (c) => {
    if (vacio(c.value)) return null;
    const v = texto(c);
    if (v.length < minimo || v.length > maximo) return error('longitud', `Debe tener entre ${minimo} y ${maximo} caracteres`);
    const mensaje = textoInvalido(v, permitido, formato);
    return mensaje ? error('caracteres', mensaje) : null;
  };
}

export const Validar = {
  obligatorio(mensaje = 'Este campo es obligatorio'): ValidatorFn {
    return (c) => (vacio(c.value) || c.value === false ? error('obligatorio', mensaje) : null);
  },

  texto(minimo: number, maximo: number): ValidatorFn {
    return conReglas(minimo, maximo, COMERCIAL, 'Usa letras, números y solo los signos . , $ % & ( ) / + -');
  },

  direccion(minimo: number, maximo: number): ValidatorFn {
    return conReglas(minimo, maximo, DIRECCION, 'Usa letras, números, espacios y solo los signos . , #');
  },

  textoLargo(maximo: number): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const v = String(c.value).trim();
      if (v.length > maximo) return error('longitud', `Máximo ${maximo} caracteres`);
      if (!TEXTO_LARGO.test(v) || MISMO_CARACTER.test(v) || !ALGUNA_LETRA.test(v)) return error('caracteres', 'Usa letras, números y signos de puntuación comunes (sin < > { } [ ] * = _ @ # ni el mismo carácter 4 veces)');
      return null;
    };
  },

  busqueda(maximo: number, conCorreo = false): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const v = texto(c);
      if (v.length > maximo) return error('longitud', `Máximo ${maximo} caracteres`);
      if (!(conCorreo ? BUSQUEDA_CORREO : BUSQUEDA).test(v)) return error('caracteres', conCorreo ? 'Solo letras, números, espacios y los signos . @ _ + -' : 'Solo letras, números, espacios, puntos y guiones');
      return null;
    };
  },

  nombre(maximo: number): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const v = texto(c);
      if (v.length < 2 || v.length > maximo) return error('longitud', `Debe tener entre 2 y ${maximo} caracteres`);
      const mensaje = nombreInvalido(v);
      return mensaje ? error('nombre', mensaje) : null;
    };
  },

  titular(): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const v = texto(c);
      if (v.length < 5 || v.length > 80) return error('longitud', 'Debe tener entre 5 y 80 caracteres');
      const mensaje = nombreInvalido(v) ?? (v.includes(' ') ? null : 'Escribe nombre y apellido como aparecen en la tarjeta');
      return mensaje ? error('titular', mensaje) : null;
    };
  },

  lugar(maximo: number): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const v = texto(c);
      if (v.length < 2 || v.length > maximo) return error('longitud', `Debe tener entre 2 y ${maximo} caracteres`);
      if (!PERSONA.test(v) || MISMO_CARACTER.test(v) || REPETIDAS.test(v)) return error('lugar', 'Solo letras y un espacio entre palabras');
      return null;
    };
  },

  catalogo(maximo: number): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const v = texto(c);
      if (v.length < 2 || v.length > maximo) return error('longitud', `Debe tener entre 2 y ${maximo} caracteres`);
      if (!PERSONA.test(v) || MISMO_CARACTER.test(v)) return error('catalogo', 'Solo letras y un espacio entre palabras');
      return null;
    };
  },

  email(): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const v = texto(c).toLowerCase();
      if (v.length < 6 || v.length > 120 || !EMAIL.test(v)) return error('email', 'Escribe un correo válido, por ejemplo nombre@correo.com');
      return null;
    };
  },

  telefono(): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const v = texto(c);
      if (!TELEFONO.test(v)) return error('telefono', 'Escribe 10 dígitos sin espacios; no empieza con 0 ni 1');
      if (new Set(v).size === 1) return error('telefono', 'No puede ser el mismo dígito repetido');
      return null;
    };
  },

  codigoPostal(): ValidatorFn {
    return (c) => (vacio(c.value) || CODIGO_POSTAL.test(texto(c)) ? null : error('codigoPostal', 'El código postal tiene 5 dígitos'));
  },

  numeroExterior(): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const v = texto(c).toUpperCase();
      if (!NUMERO_EXTERIOR.test(v)) return error('numero', 'Número de 1 a 5 dígitos con una letra opcional (ej. 120, 12B) o S/N');
      return null;
    };
  },

  sku(): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const v = texto(c).toUpperCase();
      if (v.length < 3 || v.length > 30 || !SKU.test(v)) return error('sku', 'Mayúsculas y números separados por guiones, ej. ROPA-003');
      return null;
    };
  },

  rfc(): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const v = texto(c).toUpperCase();
      if (v.length < 12 || v.length > 13 || !RFC.test(v)) return error('rfc', '12 caracteres (moral) o 13 (física), ej. TOA010101AB1');
      return null;
    };
  },

  guia(): ValidatorFn {
    return (c) => (vacio(c.value) || (GUIA.test(texto(c)) && texto(c).length >= 5 && texto(c).length <= 40) ? null : error('guia', 'Entre 5 y 40 letras y números (con al menos un número), separados por guiones'));
  },

  imagen(): ValidatorFn {
    return (c) => (vacio(c.value) || IMAGEN.test(texto(c)) ? null : error('imagen', 'Usa img/nombre.jpg o una dirección https://'));
  },

  opcionVariante(maximo: number): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const v = texto(c);
      if (v.length > maximo || !OPCION_VARIANTE.test(v)) return error('opcion', `Hasta ${maximo} letras o números separados por un espacio o punto, ej. M, 27, 128 GB`);
      return null;
    };
  },

  contrasenaNueva(): ValidatorFn {
    return (c) => {
      const v = String(c.value ?? '');
      if (v === '') return null;
      const bytes = new TextEncoder().encode(v).length;
      if (v.length < 8 || bytes > 72) return error('longitud', 'Debe tener entre 8 y 72 caracteres');
      if (/\s/.test(v)) return error('espacios', 'No puede tener espacios');
      if (!/[A-ZÁÉÍÓÚÑ]/.test(v) || !/[a-záéíóúñ]/.test(v) || !/[0-9]/.test(v)) return error('fuerza', 'Incluye una mayúscula, una minúscula y un número');
      return null;
    };
  },

  contrasenaIngresada(): ValidatorFn {
    return (c) => (new TextEncoder().encode(String(c.value ?? '')).length > 72 ? error('longitud', 'La contraseña es demasiado larga') : null);
  },

  coinciden(campo: string, confirmacion: string): ValidatorFn {
    return (grupo) => {
      const a = grupo.get(campo);
      const b = grupo.get(confirmacion);
      if (!a || !b) return null;
      const errores = { ...(b.errors ?? {}) };
      delete errores['coinciden'];
      if (b.value && a.value !== b.value) {
        errores['coinciden'] = 'Las contraseñas no coinciden';
      }
      b.setErrors(Object.keys(errores).length ? errores : null);
      return null;
    };
  },

  fechaNacimiento(): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const fecha = new Date(`${c.value}T00:00:00`);
      if (isNaN(fecha.getTime())) return error('fecha', 'Fecha no válida');
      const hoy = new Date();
      let edad = hoy.getFullYear() - fecha.getFullYear();
      const mes = hoy.getMonth() - fecha.getMonth();
      if (mes < 0 || (mes === 0 && hoy.getDate() < fecha.getDate())) edad--;
      if (fecha >= hoy || edad < 13 || edad > 120) return error('edad', 'La edad debe estar entre 13 y 120 años');
      return null;
    };
  },

  tarjeta(): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const numero = texto(c).replace(/[\s-]/g, '');
      if (!TARJETA.test(numero)) return error('tarjeta', 'Escribe de 13 a 19 dígitos');
      if (!luhn(numero)) return error('tarjeta', 'El número de tarjeta no es válido');
      return null;
    };
  },

  vencimiento(): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const v = texto(c);
      if (!VENCIMIENTO.test(v)) return error('vencimiento', 'Usa el formato MM/AA');
      const mes = Number(v.slice(0, 2));
      const anio = 2000 + Number(v.slice(3));
      const hoy = new Date();
      if (anio < hoy.getFullYear() || (anio === hoy.getFullYear() && mes < hoy.getMonth() + 1)) return error('vencida', 'La tarjeta está vencida');
      return null;
    };
  },

  cvv(): ValidatorFn {
    return (c) => (vacio(c.value) || CVV.test(texto(c)) ? null : error('cvv', '3 o 4 dígitos'));
  },

  codigoRegalo(): ValidatorFn {
    return (c) => (vacio(c.value) || CODIGO_REGALO.test(texto(c).toUpperCase().replace(/[\s-]/g, '')) ? null : error('regalo', 'Son 16 letras y números, por ejemplo ABCD-EFGH-JKLM-NP23'));
  },

  referenciaPaypal(): ValidatorFn {
    return (c) => (vacio(c.value) || PAYPAL.test(texto(c)) ? null : error('paypal', 'Entre 8 y 40 mayúsculas, números o guiones'));
  },

  dinero(minimo: number, maximo: number): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const v = String(c.value).trim();
      if (!/^\d+(\.\d{1,2})?$/.test(v)) return error('dinero', 'Escribe una cantidad con máximo 2 decimales');
      const n = Number(v);
      if (n < minimo || n > maximo) return error('rango', `Debe estar entre ${minimo} y ${maximo}`);
      return null;
    };
  },

  entero(minimo: number, maximo: number): ValidatorFn {
    return (c) => {
      if (vacio(c.value)) return null;
      const v = String(c.value).trim();
      if (!/^-?\d+$/.test(v)) return error('entero', 'Escribe un número entero');
      const n = Number(v);
      if (n < minimo || n > maximo) return error('rango', `Debe estar entre ${minimo} y ${maximo}`);
      return null;
    };
  },

  menorQue(campoMenor: string, campoMayor: string, mensaje: string): ValidatorFn {
    return (grupo) => {
      const menor = grupo.get(campoMenor)?.value;
      const mayor = grupo.get(campoMayor)?.value;
      if (vacio(menor) || vacio(mayor)) return null;
      return Number(menor) >= Number(mayor) ? error('orden', mensaje) : null;
    };
  },

  rango(campoDesde: string, campoHasta: string, mensaje: string): ValidatorFn {
    return (grupo) => {
      const desde = grupo.get(campoDesde)?.value;
      const hasta = grupo.get(campoHasta)?.value;
      if (vacio(desde) || vacio(hasta)) return null;
      const a = isNaN(Number(desde)) ? desde : Number(desde);
      const b = isNaN(Number(hasta)) ? hasta : Number(hasta);
      return a > b ? error('rango', mensaje) : null;
    };
  },

  palabra(esperada: string): ValidatorFn {
    return (c) => (vacio(c.value) || texto(c) === esperada ? null : error('palabra', `Escribe ${esperada} en mayúsculas`));
  },

  calificacion(): ValidatorFn {
    return (c) => (Number.isInteger(c.value) && c.value >= 1 && c.value <= 5 ? null : error('calificacion', 'Elige de 1 a 5 estrellas'));
  },

  alMenosUno(mensaje: string): ValidatorFn {
    return (c) => (Array.isArray(c.value) && c.value.length > 0 ? null : error('alMenosUno', mensaje));
  }
};

export function luhn(numero: string): boolean {
  let suma = 0;
  let duplicar = false;
  for (let i = numero.length - 1; i >= 0; i--) {
    let digito = Number(numero[i]);
    if (duplicar) {
      digito *= 2;
      if (digito > 9) digito -= 9;
    }
    suma += digito;
    duplicar = !duplicar;
  }
  return suma % 10 === 0;
}

export function primerError(control: AbstractControl | null): string | null {
  if (!control || !control.errors) return null;
  const valor = Object.values(control.errors)[0];
  return typeof valor === 'string' ? valor : 'Revisa este campo';
}

export function errorArchivoImagen(archivo: File): string | null {
  if (!TIPOS_IMAGEN.includes(archivo.type)) {
    return 'Solo se aceptan imágenes JPG, PNG o WEBP';
  }
  if (archivo.size === 0) {
    return 'El archivo está vacío';
  }
  if (archivo.size > TAMANO_IMAGEN) {
    return 'La imagen pesa más de 2 MB';
  }
  return null;
}

export function limpiar(valor: unknown): string | undefined {
  const v = String(valor ?? '').trim();
  return v === '' ? undefined : v;
}
