/**
 * Cliente HTTP del panel administrativo.
 * Envía la cookie de sesión y, en las escrituras, el token CSRF que el
 * `AdminGuard` guarda al confirmar la sesión.
 */
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/$/, '');

let csrfToken: string | null = null;
let redirigiendoALogin = false;

export function fijarCsrfAdmin(token: string | null): void {
  csrfToken = token;
}

/**
 * La sesión caducó o fue revocada. Se vuelve al login una sola vez, aunque
 * varias peticiones reciban 401 a la vez.
 */
function redirigirAlLogin(): void {
  if (redirigiendoALogin) return;
  redirigiendoALogin = true;
  window.location.assign('/admin/login');
}

export class ErrorApiAdmin extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ErrorApiAdmin';
    this.status = status;
  }
}

type CuerpoError = { message?: string | string[] } | null;

const ESPERA_REINTENTO_401_MS = 400;

/** Espera `ms`, pero se corta al instante si la petición se cancela. */
function esperar(ms: number, signal?: AbortSignal | null): Promise<void> {
  return new Promise((resolver) => {
    const temporizador = window.setTimeout(resolver, ms);
    signal?.addEventListener(
      'abort',
      () => {
        window.clearTimeout(temporizador);
        resolver();
      },
      { once: true },
    );
  });
}

async function solicitar<T>(endpoint: string, init: RequestInit = {}): Promise<T> {
  const metodo = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (metodo !== 'GET' && csrfToken) headers.set('X-CSRF-Token', csrfToken);

  const enviar = () =>
    fetch(`${API_URL}${endpoint}`, {
      ...init,
      headers,
      credentials: 'include',
    });

  let response = await enviar();

  // Un 401 aislado en una lectura puede deberse a una carrera con otra petición
  // que acaba de renovar la cookie. Se reintenta una vez antes de dar la
  // sesión por perdida; las escrituras no se repiten.
  if (response.status === 401 && metodo === 'GET' && !init.signal?.aborted) {
    await esperar(ESPERA_REINTENTO_401_MS, init.signal);
    if (!init.signal?.aborted) response = await enviar();
  }

  if (!response.ok) {
    if (response.status === 401) redirigirAlLogin();
    const cuerpo = (await response.json().catch(() => null)) as CuerpoError;
    const mensaje = Array.isArray(cuerpo?.message) ? cuerpo.message[0] : cuerpo?.message;
    throw new ErrorApiAdmin(response.status, mensaje ?? `Error del servicio (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function pedirJson<T>(endpoint: string, signal?: AbortSignal): Promise<T> {
  return solicitar<T>(endpoint, { signal });
}

export function enviarJson<T>(
  metodo: 'POST' | 'PUT',
  endpoint: string,
  cuerpo: unknown,
): Promise<T> {
  return solicitar<T>(endpoint, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  });
}

/** El backend espera el archivo en el campo `archivo`. */
export function enviarArchivo<T>(endpoint: string, archivo: File): Promise<T> {
  const formulario = new FormData();
  formulario.append('archivo', archivo);
  return solicitar<T>(endpoint, { method: 'POST', body: formulario });
}

/** Quita la hora de una fecha ISO. El panel trabaja con AAAA-MM-DD. */
export function soloFecha(valor: string | null | undefined): string | null {
  return valor ? valor.slice(0, 10) : null;
}

/** DELETE sin cuerpo. El API responde 204. */
export function borrar(endpoint: string): Promise<void> {
  return solicitar<void>(endpoint, { method: 'DELETE' });
}

/**
 * Descarga un archivo con la cookie de sesión. El nombre lo pone el cliente
 * en el enlace de descarga, no la cabecera del servidor.
 */
export async function descargarBlob(
  endpoint: string,
  parametros: Record<string, string | undefined>,
  nombreArchivo: string,
): Promise<void> {
  const consulta = new URLSearchParams();
  for (const [clave, valor] of Object.entries(parametros)) {
    if (valor) consulta.set(clave, valor);
  }
  const response = await fetch(`${API_URL}${endpoint}?${consulta.toString()}`, {
    credentials: 'include',
    headers: { Accept: 'text/csv, application/pdf, application/octet-stream, */*' },
  });
  if (response.status === 401) {
    redirigirAlLogin();
    return;
  }
  if (!response.ok) {
    const cuerpo = (await response.json().catch(() => null)) as CuerpoError;
    const mensaje = Array.isArray(cuerpo?.message) ? cuerpo.message[0] : cuerpo?.message;
    throw new ErrorApiAdmin(response.status, mensaje ?? `Error del servicio (${response.status})`);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}
