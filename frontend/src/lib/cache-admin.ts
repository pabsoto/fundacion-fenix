/**
 * Caché en memoria para los listados del panel.
 *
 * Evita repetir la misma petición al cambiar de pestaña o al volver a una
 * página ya visitada durante unos segundos. No se usa en pruebas para que
 * cada caso parta de un estado limpio.
 */
const TTL_POR_DEFECTO_MS = 60_000;

type Entrada = {
  valor: unknown;
  expira: number;
};

const entradas = new Map<string, Entrada>();

function cacheActiva(): boolean {
  return import.meta.env.MODE !== 'test';
}

export function leerCacheAdmin<T>(clave: string): T | undefined {
  if (!cacheActiva()) return undefined;
  const entrada = entradas.get(clave);
  if (!entrada) return undefined;
  if (entrada.expira <= Date.now()) {
    entradas.delete(clave);
    return undefined;
  }
  return entrada.valor as T;
}

export function guardarCacheAdmin<T>(
  clave: string,
  valor: T,
  ttlMs = TTL_POR_DEFECTO_MS,
): void {
  if (!cacheActiva()) return;
  entradas.set(clave, { valor, expira: Date.now() + ttlMs });
}

export function invalidarCacheAdmin(prefijo?: string): void {
  if (prefijo === undefined) {
    entradas.clear();
    return;
  }
  for (const clave of entradas.keys()) {
    if (clave.startsWith(prefijo)) entradas.delete(clave);
  }
}

export async function conCacheAdmin<T>(
  clave: string,
  cargar: () => Promise<T>,
  ttlMs = TTL_POR_DEFECTO_MS,
): Promise<T> {
  if (!cacheActiva()) return cargar();

  const guardado = leerCacheAdmin<T>(clave);
  if (guardado !== undefined) return guardado;

  const valor = await cargar();
  guardarCacheAdmin(clave, valor, ttlMs);
  return valor;
}
