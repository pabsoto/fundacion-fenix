import { describe, expect, it } from 'vitest';
import { validarAnimal, type AnimalFormulario } from '@/schemas/animal';
import { textosAdmin } from '@/content/textos-admin';

const textos = textosAdmin.registrarAnimal;

function formulario(cambios: Partial<AnimalFormulario> = {}): AnimalFormulario {
  return {
    nombre: 'Luna',
    especie: 'gato',
    sexo: null,
    edadValor: '',
    edadUnidad: 'años',
    fechaIngreso: '',
    fotoIngreso: null,
    adoptado: true,
    adoptadoPor: 'Ana Pérez',
    direccionAdoptante: '',
    telefonoAdoptante: '',
    fotoAdopcion: null,
    ...cambios,
  };
}

describe('validarAnimal teléfono del adoptante', () => {
  it('envía null si el teléfono está vacío', () => {
    const resultado = validarAnimal(formulario({ telefonoAdoptante: '   ' }));
    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect(resultado.datos.telefonoAdoptante).toBeNull();
  });

  it('normaliza un teléfono con espacios, guiones y paréntesis', () => {
    const resultado = validarAnimal(formulario({ telefonoAdoptante: '+591 (712) 345-67' }));
    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect(resultado.datos.telefonoAdoptante).toBe('+59171234567');
  });

  it('rechaza un formato inválido', () => {
    const resultado = validarAnimal(formulario({ telefonoAdoptante: '12345' }));
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.errores.telefonoAdoptante).toBe(textos.telefonoError);
  });

  it('no envía el teléfono si el animal no está adoptado', () => {
    const resultado = validarAnimal(
      formulario({ adoptado: false, adoptadoPor: '', telefonoAdoptante: '71234567' }),
    );
    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect(resultado.datos.telefonoAdoptante).toBeNull();
  });
});
