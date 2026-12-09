import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const MODULOS = fileURLToPath(new URL('..', import.meta.url));

function archivos(directorio: string): string[] {
  return readdirSync(directorio).flatMap((nombre) => {
    const ruta = join(directorio, nombre);
    return statSync(ruta).isDirectory() ? archivos(ruta) : [ruta];
  });
}

/** Controladores, servicios y DTOs que responden a la landing. */
function esSuperficiePublica(ruta: string): boolean {
  const normal = ruta.replaceAll('\\', '/');
  return (
    normal.endsWith('.ts') &&
    !normal.endsWith('.spec.ts') &&
    (normal.includes('/impacto-publico/') ||
      normal.includes('/health/') ||
      /\/[^/]*(publico|publicas|publicos)[^/]*\.ts$/.test(normal))
  );
}

describe('el teléfono del adoptante no sale en la API pública', () => {
  const publicos = archivos(MODULOS).filter(esSuperficiePublica);

  it('encuentra la superficie pública', () => {
    expect(publicos.length).toBeGreaterThan(5);
  });

  it('ningún archivo público menciona al adoptante ni a la tabla animales', () => {
    const prohibido = [
      'telefonoAdoptante',
      'telefono_adoptante',
      'nombreAdoptante',
      'direccionAdoptante',
      'nombre_adoptante',
      'direccion_adoptante',
      'entities/animal.entity',
    ];

    for (const ruta of publicos) {
      const codigo = readFileSync(ruta, 'utf8');
      for (const termino of prohibido) {
        expect(codigo, ruta).not.toContain(termino);
      }
    }
  });
});
