const ENCABEZADOS_OMITIDOS = ['host', 'cf-connecting-ip', 'cf-ipcountry', 'cf-ray', 'cf-visitor', 'x-forwarded-proto', 'x-real-ip'];

export async function onRequest({ request, env }) {
  const destino = (env.API_ORIGEN || 'https://back-tienda-e-comerce-2lec.onrender.com').replace(/\/$/, '');
  const url = new URL(request.url);
  const encabezados = new Headers(request.headers);
  ENCABEZADOS_OMITIDOS.forEach((nombre) => encabezados.delete(nombre));
  encabezados.set('x-forwarded-for', request.headers.get('cf-connecting-ip') || '');

  const respuesta = await fetch(destino + url.pathname + url.search, {
    method: request.method,
    headers: encabezados,
    body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer(),
    redirect: 'manual'
  });

  const salida = new Headers(respuesta.headers);
  salida.delete('access-control-allow-origin');
  salida.delete('access-control-allow-credentials');
  return new Response(respuesta.body, { status: respuesta.status, statusText: respuesta.statusText, headers: salida });
}
