import { Injectable, Logger } from '@nestjs/common';

const URL_MYMEMORY = 'https://api.mymemory.translated.net/get';
const PAR = 'es|en';
/** El parámetro `q` admite como máximo 500 bytes. */
const MAXIMO_BYTES = 450;
const TIEMPO_MS = 8000;

type RespuestaMyMemory = {
  responseStatus?: number;
  responseData?: { translatedText?: string };
};

@Injectable()
export class TraduccionMyMemoryService {
  private readonly logger = new Logger(TraduccionMyMemoryService.name);

  /**
   * Traduce de español a inglés. Si MyMemory no responde o se acabó la cuota,
   * devuelve null y la campaña se guarda igual, en español.
   * En los tests no llama a la red.
   */
  async alIngles(texto: string): Promise<string | null> {
    if (process.env.VITEST === 'true') return null;
    return traducirAlIngles(texto, {
      clave: process.env.MYMEMORY_KEY,
      correo: process.env.MYMEMORY_EMAIL,
      alFallar: (motivo) => this.logger.warn(motivo),
    });
  }
}

export async function traducirAlIngles(
  texto: string,
  opciones: {
    clave?: string;
    correo?: string;
    fetchImpl?: typeof fetch;
    alFallar?: (motivo: string) => void;
  } = {},
): Promise<string | null> {
  const limpio = texto.trim();
  if (!limpio) return null;
  const pedir = opciones.fetchImpl ?? fetch;
  const partes: string[] = [];
  for (const trozo of trozos(limpio)) {
    const traducido = await pedirTrozo(trozo, pedir, opciones);
    if (!traducido) {
      opciones.alFallar?.('MyMemory no devolvió la traducción al inglés');
      return null;
    }
    partes.push(traducido);
  }
  const junto = partes.join(' ').trim();
  return junto || null;
}

async function pedirTrozo(
  trozo: string,
  pedir: typeof fetch,
  opciones: { clave?: string; correo?: string },
): Promise<string | null> {
  const url = new URL(URL_MYMEMORY);
  url.searchParams.set('q', trozo);
  url.searchParams.set('langpair', PAR);
  url.searchParams.set('mt', '1');
  if (opciones.clave) url.searchParams.set('key', opciones.clave);
  if (opciones.correo) url.searchParams.set('de', opciones.correo);

  const controlador = new AbortController();
  const timer = setTimeout(() => controlador.abort(), TIEMPO_MS);
  try {
    const respuesta = await pedir(url, { signal: controlador.signal });
    if (!respuesta.ok) return null;
    const cuerpo = (await respuesta.json()) as RespuestaMyMemory;
    const traducido = cuerpo.responseData?.translatedText?.trim() ?? '';
    if (!traducido || traducido.startsWith('MYMEMORY WARNING')) return null;
    if (cuerpo.responseStatus && cuerpo.responseStatus >= 400) return null;
    return traducido;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function trozos(texto: string): string[] {
  if (bytes(texto) <= MAXIMO_BYTES) return [texto];
  const partes: string[] = [];
  let actual = '';
  for (const frase of texto.split(/(?<=[.!?\n])\s+/)) {
    const candidato = actual ? `${actual} ${frase}` : frase;
    if (bytes(candidato) <= MAXIMO_BYTES) {
      actual = candidato;
      continue;
    }
    if (actual) partes.push(actual);
    if (bytes(frase) <= MAXIMO_BYTES) {
      actual = frase;
      continue;
    }
    actual = '';
    partes.push(...cortar(frase));
  }
  if (actual) partes.push(actual);
  return partes;
}

function cortar(texto: string): string[] {
  const partes: string[] = [];
  let actual = '';
  for (const caracter of texto) {
    if (bytes(actual + caracter) > MAXIMO_BYTES) {
      if (actual) partes.push(actual);
      actual = caracter;
    } else {
      actual += caracter;
    }
  }
  if (actual) partes.push(actual);
  return partes;
}

function bytes(texto: string): number {
  return new TextEncoder().encode(texto).byteLength;
}
