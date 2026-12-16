import { describe, expect, it, vi } from 'vitest';
import { traducirAlIngles } from './mymemory.service.js';

function respuesta(cuerpo: unknown, ok = true): Response {
  return {
    ok,
    json: async () => cuerpo,
  } as Response;
}

describe('traducirAlIngles', () => {
  it('pide español a inglés y devuelve el texto', async () => {
    const fetchImpl = vi.fn(async () =>
      respuesta({
        responseStatus: 200,
        responseData: { translatedText: 'Luna found a home' },
      }),
    );

    const texto = await traducirAlIngles('Luna encontró un hogar', { fetchImpl });

    expect(texto).toBe('Luna found a home');
    const url = String(fetchImpl.mock.calls[0]?.[0]);
    expect(url).toContain('langpair=es%7Cen');
    expect(url).toContain('q=Luna+encontr%C3%B3+un+hogar');
  });

  it('no guarda el aviso de cuota como si fuera la traducción', async () => {
    const fetchImpl = vi.fn(async () =>
      respuesta({
        responseStatus: 429,
        responseData: {
          translatedText: 'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS',
        },
      }),
    );

    expect(await traducirAlIngles('Jornada en El Alto', { fetchImpl })).toBeNull();
  });

  it('parte un texto que no cabe en una sola petición', async () => {
    const largo = `${'Esterilización gratuita. '.repeat(40)}Fin.`;
    const fetchImpl = vi.fn(async (url: URL) => {
      const q = new URL(url).searchParams.get('q') ?? '';
      return respuesta({
        responseStatus: 200,
        responseData: { translatedText: `EN ${q.length}` },
      });
    });

    const texto = await traducirAlIngles(largo, { fetchImpl });

    expect(fetchImpl.mock.calls.length).toBeGreaterThan(1);
    expect(texto?.startsWith('EN ')).toBe(true);
  });
});
