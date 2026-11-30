export type TipoOpciones = 'ninguna' | 'talla' | 'numero' | 'capacidad' | 'presentacion';
export type EstadoPedido = 'pendiente' | 'pagado' | 'enviado' | 'entregado' | 'cancelado';

export interface Variante {
  idVariante?: number;
  sku?: string;
  talla?: string;
  color?: string;
  capacidad?: string;
  presentacion?: string;
  precioExtra?: number;
  stock?: number;
  activo?: boolean;
}

export interface Imagen {
  idImagen: number;
  tipo: string;
  url: string;
}

export interface Producto {
  sku: string;
  idProveedor?: number;
  proveedor?: string;
  nombre: string;
  descripcion?: string;
  precio: number;
  precioOferta?: number;
  tipoOpciones: TipoOpciones;
  stock?: number;
  stockTotal?: number;
  requiereEnvio?: boolean;
  soloMayores?: boolean;
  imagenUrl?: string;
  activo?: boolean;
  fechaAlta?: string;
  calificacion?: number;
  numResenas?: number;
  subcategorias?: number[];
  categorias?: string[];
  variantes?: Variante[];
}

export interface Subcategoria {
  idSubcategoria?: number;
  idCategoria: number;
  nombre: string;
  descripcion?: string;
}

export interface Categoria {
  idCategoria?: number;
  nombre: string;
  descripcion?: string;
  totalProductos?: number;
  subcategorias?: Subcategoria[];
}

export interface Usuario {
  idUsuario?: number;
  idRol?: number;
  rol?: string;
  nombre: string;
  apellidos: string;
  email: string;
  contrasena?: string;
  telefono?: string;
  fechaNacimiento?: string;
  fechaRegistro?: string;
  activo?: boolean;
  totalPedidos?: number;
}

export interface Direccion {
  idDireccion?: number;
  idUsuario?: number;
  calle: string;
  numero: string;
  colonia: string;
  ciudad: string;
  estado: string;
  codigoPostal: string;
  referencias?: string;
  esPrincipal?: boolean;
}

export interface DetallePedido {
  idDetalle?: number;
  idPedido?: number;
  sku: string;
  nombre?: string;
  imagenUrl?: string;
  idVariante?: number;
  variante?: string;
  cantidad: number;
  precioUnitario: number;
  importe: number;
}

export interface Pago {
  idPago: number;
  idPedido: number;
  idMetodo: number;
  metodo: string;
  cliente?: string;
  monto: number;
  fechaPago: string;
  referencia: string;
  estado: string;
}

export interface TarjetaRegalo {
  idTarjeta?: number;
  idPedido?: number;
  codigo?: string;
  ultimos4: string;
  monto: number;
  saldo: number;
  activa: boolean;
  fechaEmision?: string;
}

export interface Pedido {
  idPedido: number;
  idDireccion: number;
  idUsuario?: number;
  cliente?: string;
  email?: string;
  fechaPedido: string;
  estado: EstadoPedido;
  subtotal: number;
  costoEnvio: number;
  total: number;
  paqueteria?: string;
  numeroGuia?: string;
  metodoPago?: string;
  totalArticulos?: number;
  direccion?: Direccion;
  pago?: Pago;
  detalles?: DetallePedido[];
  tarjetasRegalo?: TarjetaRegalo[];
}

export interface ArticuloPedido {
  sku: string;
  idVariante?: number;
  cantidad: number;
}

export interface NuevoPedido {
  idDireccion: number;
  articulos: ArticuloPedido[];
}

export interface SolicitudPago {
  idMetodo: number;
  numeroTarjeta?: string;
  titular?: string;
  vencimiento?: string;
  cvv?: string;
  referenciaPaypal?: string;
  codigoRegalo?: string;
}

export interface MetodoPago {
  idMetodo: number;
  nombre: string;
  activo?: boolean;
}

export interface Resena {
  idResena?: number;
  idUsuario?: number;
  autor?: string;
  sku: string;
  producto?: string;
  calificacion: number;
  comentario?: string;
  fecha?: string;
}

export interface Proveedor {
  idProveedor?: number;
  razonSocial: string;
  rfc: string;
  contacto?: string;
  telefono?: string;
  email?: string;
  totalProductos?: number;
}

export interface CambioEstadoPedido {
  estado: EstadoPedido;
  paqueteria?: string;
  numeroGuia?: string;
}

export interface CambioUsuario {
  idRol?: number;
  activo?: boolean;
}

export interface Dashboard {
  indicadores: { ventas: number; pedidos: number; clientes: number; ticketPromedio: number };
  ventasPorDia: { fecha: string; monto: number }[];
  masVendidos: { sku: string; nombre: string; imagenUrl?: string; unidadesVendidas: number; totalVendido: number }[];
  stockBajo: { sku: string; nombre: string; stockTotal: number }[];
  pedidosRecientes: { idPedido: number; cliente: string; fechaPedido: string; estado: EstadoPedido; total: number }[];
}

export interface Mensaje {
  mensaje: string;
}

export interface Miga {
  texto: string;
  ruta?: string;
}

export const ESTADOS_PEDIDO: Record<EstadoPedido, string> = {
  pendiente: 'Pendiente de pago',
  pagado: 'Pagado',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado'
};

export const ROLES = [
  { idRol: 1, nombre: 'administrador', texto: 'Administrador' },
  { idRol: 2, nombre: 'empleado', texto: 'Empleado' },
  { idRol: 3, nombre: 'cliente', texto: 'Cliente' }
];

export const ESTADOS_MEXICO = [
  'Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche', 'Chiapas', 'Chihuahua',
  'Ciudad de México', 'Coahuila', 'Colima', 'Durango', 'Estado de México', 'Guanajuato', 'Guerrero',
  'Hidalgo', 'Jalisco', 'Michoacán', 'Morelos', 'Nayarit', 'Nuevo León', 'Oaxaca', 'Puebla', 'Querétaro',
  'Quintana Roo', 'San Luis Potosí', 'Sinaloa', 'Sonora', 'Tabasco', 'Tamaulipas', 'Tlaxcala', 'Veracruz',
  'Yucatán', 'Zacatecas'
];

export const IMAGEN_RESPALDO = 'img/hero.jpg';

export function precioFinal(p: Pick<Producto, 'precio' | 'precioOferta'>): number {
  return p.precioOferta ?? p.precio;
}

export function textoVariante(v: Variante): string {
  return [v.color, v.talla, v.capacidad, v.presentacion].filter((x) => !!x).join(' · ');
}

export function iniciales(nombre: string): string {
  return nombre.split(/\s+/).filter((p) => p).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}
