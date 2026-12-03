import { listAnimales } from '@/services/admin/animales.service';
import { listCampanas } from '@/services/admin/campanas.service';
import { TAMANO_PAGINA_ADMIN } from '@/types/admin';

const PRECARGAS: Record<string, () => Promise<unknown>> = {
  '/admin/animales': () =>
    listAnimales(
      { filtro: 'todos', pagina: 1, limite: TAMANO_PAGINA_ADMIN },
      { conFotos: false },
    ),
  '/admin/campanas': () => listCampanas({ pagina: 1, limite: TAMANO_PAGINA_ADMIN }),
};

/**
 * Pide en segundo plano la primera página de una pestaña cuando el cursor o el
 * foco llegan a ella. Deja el resultado en la caché del panel: al entrar, la
 * lista aparece sin esperar a la red. Un fallo aquí nunca se muestra.
 */
export function precargarPestanaAdmin(ruta: string): void {
  const precargar = PRECARGAS[ruta];
  if (precargar) void precargar().catch(() => undefined);
}
