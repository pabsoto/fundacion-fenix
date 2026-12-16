import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  MENSAJE_TELEFONO_ADOPTANTE,
  RegistrarAnimalDto,
} from './registrar-animal.dto.js';

const adoptado = {
  nombre: 'Luna',
  especie: 'gato',
  adoptado: true,
  nombreAdoptante: 'Ana Pérez',
  direccionAdoptante: 'Calle 1',
  fechaAdopcion: '2026-01-15',
};

async function revisar(cambios: object): Promise<{
  dto: RegistrarAnimalDto;
  mensajes: string[];
}> {
  const dto = plainToInstance(RegistrarAnimalDto, { ...adoptado, ...cambios });
  const errores = await validate(dto, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  return {
    dto,
    mensajes: errores.flatMap((error) => Object.values(error.constraints ?? {})),
  };
}

describe('RegistrarAnimalDto direccionAdoptante', () => {
  it('es opcional y un valor vacío queda en null', async () => {
    for (const vacio of [undefined, null, '', '   ']) {
      const { dto, mensajes } = await revisar({ direccionAdoptante: vacio });
      expect(mensajes, String(vacio)).toEqual([]);
      expect(dto.direccionAdoptante ?? null, String(vacio)).toBeNull();
    }
  });
});

describe('RegistrarAnimalDto telefonoAdoptante', () => {
  it('es opcional y un valor vacío queda en null', async () => {
    await expect(revisar({})).resolves.toMatchObject({ mensajes: [] });

    for (const vacio of ['', '   ', '()', ' - ', '( )']) {
      const { dto, mensajes } = await revisar({ telefonoAdoptante: vacio });
      expect(mensajes, vacio).toEqual([]);
      expect(dto.telefonoAdoptante, vacio).toBeNull();
    }
  });

  it.each([
    ['7123456', '7123456'],
    ['71234567', '71234567'],
    ['712-34567', '71234567'],
    ['(712) 34567', '71234567'],
    ['+59171234567', '+59171234567'],
    ['+591 712-34567', '+59171234567'],
    ['  +591 (712) 34567  ', '+59171234567'],
  ])('acepta %s y lo normaliza a %s', async (entrada, esperado) => {
    const { dto, mensajes } = await revisar({ telefonoAdoptante: entrada });
    expect(mensajes).toEqual([]);
    expect(dto.telefonoAdoptante).toBe(esperado);
  });

  it.each(['123456', '1234567890123456', '7123abcd', '++59171234567', '591 712'])(
    'rechaza %s',
    async (entrada) => {
      const { mensajes } = await revisar({ telefonoAdoptante: entrada });
      expect(mensajes).toContain(MENSAJE_TELEFONO_ADOPTANTE);
    },
  );
});
