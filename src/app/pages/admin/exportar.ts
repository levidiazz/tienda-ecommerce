export function exportarCsv(nombre: string, encabezados: string[], filas: (string | number)[][]): void {
  const celda = (valor: string | number) => {
    const texto = String(valor ?? '');
    const seguro = /^[=+\-@]/.test(texto) ? `'${texto}` : texto;
    return `"${seguro.replace(/"/g, '""')}"`;
  };
  const contenido = [encabezados, ...filas].map((fila) => fila.map(celda).join(',')).join('\r\n');
  const archivo = new Blob(['﻿' + contenido], { type: 'text/csv;charset=utf-8' });
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = `${nombre}-${new Date().toISOString().slice(0, 10)}.csv`;
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}
