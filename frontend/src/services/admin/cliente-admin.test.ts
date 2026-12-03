import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorApiAdmin, pedirJson } from './cliente-admin';

function respuesta(status: number, cuerpo: unknown = {}): Response {
  return new Response(JSON.stringify(cuerpo), { status });
}

describe('cliente-admin: 401 en lecturas', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reintenta una vez un GET que recibe 401 y devuelve el resultado', async () => {
    const fetchFalso = vi
      .fn()
      .mockResolvedValueOnce(respuesta(401))
      .mockResolvedValueOnce(respuesta(200, { ok: true }));
    vi.stubGlobal('fetch', fetchFalso);

    await expect(pedirJson('/admin/campanas')).resolves.toEqual({ ok: true });
    expect(fetchFalso).toHaveBeenCalledTimes(2);
  });

  it('si el segundo intento también es 401, falla con ErrorApiAdmin', async () => {
    const asignar = vi.fn();
    vi.stubGlobal('location', { assign: asignar });
    const fetchFalso = vi.fn().mockImplementation(async () => respuesta(401));
    vi.stubGlobal('fetch', fetchFalso);

    await expect(pedirJson('/admin/campanas')).rejects.toBeInstanceOf(ErrorApiAdmin);
    expect(fetchFalso).toHaveBeenCalledTimes(2);
    expect(asignar).toHaveBeenCalledWith('/admin/login');
  });
});
