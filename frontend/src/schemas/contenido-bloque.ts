import { textosAdmin } from '@/content/textos-admin';

/** Límites de `ActualizarContenidoDto`. */
export const MAX_TITULO_CONTENIDO = 300;
export const MAX_TEXTO_CONTENIDO = 4_000;

/**
 * La landing no pinta un título en estos bloques: solo el párrafo.
 * El formulario no lo pide y el guardado manda el título vacío.
 */
const CLAVES_SIN_TITULO = new Set([
  'estadistica_total_etiqueta',
  'pilares_futuro',
  'programa_intro',
  'programa_alcance',
  'programa_igualdad',
  'programa_comunidades',
  'financiamiento_impacto',
  'financiamiento_llamado',
  'donaciones_agradecimiento',
]);

/**
 * Bloques cuya foto usa la landing (`image(clave)`), aunque la fila aún no
 * tenga `imagenUrl`. El resto no muestra reemplazo de imagen.
 */
const CLAVES_CON_IMAGEN = new Set([
  'hero_principal',
  'quienes_somos_fundadora',
  'quienes_somos_fenix',
  'pilar_rehabilitacion',
  'pilar_educacion',
  'pilar_esterilizacion',
  'programa_encabezado',
  'financiamiento_intro',
]);

export type BorradorBloque = {
  tituloEs: string;
  tituloEn: string;
  textoEs: string;
  textoEn: string;
  visible: boolean;
};

export type ErroresBloque = Partial<
  Record<'tituloEs' | 'tituloEn' | 'textoEs' | 'textoEn', string>
>;

export function bloqueMuestraImagen(bloque: {
  clave: string;
  imagenUrl: string | null;
}): boolean {
  return bloque.imagenUrl != null || CLAVES_CON_IMAGEN.has(bloque.clave);
}

/** La landing muestra un título propio. Si no, el bloque es solo el párrafo. */
export function bloqueUsaTitulo(clave: string): boolean {
  return !CLAVES_SIN_TITULO.has(clave);
}

/** Nombre visible: el título en español, el párrafo si no hay título, o la clave. */
export function nombreBloque(bloque: {
  clave: string;
  tituloEs: string | null;
  textoEs?: string | null;
}): string {
  const titulo = bloque.tituloEs?.split('\n')[0]?.trim();
  if (titulo && bloqueUsaTitulo(bloque.clave)) return titulo;
  if (!bloqueUsaTitulo(bloque.clave)) {
    const texto = bloque.textoEs?.split('\n')[0]?.trim();
    if (texto) return texto;
  }
  return titulo || bloque.clave;
}

function campo(valor: string, maximo: number, largo: string): string | undefined {
  const limpio = valor.trim();
  if (!limpio) return textosAdmin.supuestos.obligatorio;
  if (limpio.length > maximo) return largo;
  return undefined;
}

export function validarBloque(borrador: BorradorBloque, clave: string): ErroresBloque | null {
  const textos = textosAdmin.contenido;
  const errores: ErroresBloque = {};
  if (bloqueUsaTitulo(clave)) {
    const tituloEs = campo(borrador.tituloEs, MAX_TITULO_CONTENIDO, textos.tituloLargo);
    const tituloEn = campo(borrador.tituloEn, MAX_TITULO_CONTENIDO, textos.tituloLargo);
    if (tituloEs) errores.tituloEs = tituloEs;
    if (tituloEn) errores.tituloEn = tituloEn;
  }
  const textoEs = campo(borrador.textoEs, MAX_TEXTO_CONTENIDO, textos.textoLargo);
  const textoEn = campo(borrador.textoEn, MAX_TEXTO_CONTENIDO, textos.textoLargo);
  if (textoEs) errores.textoEs = textoEs;
  if (textoEn) errores.textoEn = textoEn;
  return Object.keys(errores).length > 0 ? errores : null;
}
