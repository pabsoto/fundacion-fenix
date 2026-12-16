import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  Between,
  DataSource,
  EntityManager,
  IsNull,
  QueryFailedError,
  Repository,
} from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Auditoria } from '../auditoria/entities/auditoria.entity.js';
import { CampanasAdminService } from './campanas-admin.service.js';
import { GuardarCampanaDto } from './dto/guardar-campana.dto.js';
import { StorageService } from '../storage/storage.service.js';
import { TraduccionMyMemoryService } from '../traduccion/mymemory.service.js';
import { Campana } from './entities/campana.entity.js';
import { FotoCampana } from './entities/foto-campana.entity.js';

const ADMIN_ID = '11111111-1111-1111-1111-111111111111';
const OTRO_ADMIN = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const CAMPANA_ID = '22222222-2222-2222-2222-222222222222';

const entrada: GuardarCampanaDto = {
  tituloEs: 'Campaña Villa Adela',
  tituloEn: 'Villa Adela campaign',
  descripcionEs: 'Esterilización gratuita',
  descripcionEn: null,
  lugar: 'Villa Adela, El Alto',
  fecha: '2026-11-21',
  estado: 'publicada',
};

function crearCampana(cambios: Partial<Campana> = {}): Campana {
  return Object.assign(new Campana(), {
    id: CAMPANA_ID,
    tituloEs: 'Borrador anterior',
    tituloEn: null,
    descripcionEs: null,
    descripcionEn: null,
    lugar: null,
    fecha: null,
    estado: 'borrador',
    perrosMachos: 3,
    perrosHembras: 4,
    gatosMachos: 1,
    gatosHembras: 2,
    esHistorico: false,
    eliminadoEn: null,
    eliminadoPorId: null,
    eliminadoPor: null,
    creadoPorId: OTRO_ADMIN,
    creadoPor: null,
    actualizadoPorId: OTRO_ADMIN,
    actualizadoPor: null,
    creadoEn: new Date('2026-01-01T00:00:00.000Z'),
    actualizadoEn: new Date('2026-01-01T00:00:00.000Z'),
    ...cambios,
  });
}

/** Constructor de consultas de TypeORM falso: encadena y resuelve lo configurado. */
function crearQb(resultados: {
  paginaCampanas?: [Campana[], number];
  suma?: Record<string, string | number>;
  anios?: number[];
  meses?: number[];
}) {
  const llamadas: { metodo: string; args: unknown[] }[] = [];
  // El servicio crea varios query builders. Este falso los representa con una
  // cola: cada `select` de año o mes encola el resultado que devolverá el
  // siguiente `getRawMany`.
  const selects: ('anios' | 'meses')[] = [];
  const qb: Record<string, unknown> = {};
  for (const metodo of [
    'select',
    'addSelect',
    'where',
    'andWhere',
    'orderBy',
    'addOrderBy',
    'offset',
    'limit',
  ]) {
    qb[metodo] = vi.fn((...args: unknown[]) => {
      llamadas.push({ metodo, args });
      if (metodo === 'select' && typeof args[0] === 'string') {
        if (args[0].includes('YEAR')) selects.push('anios');
        else if (args[0].includes('MONTH')) selects.push('meses');
      }
      return qb;
    });
  }
  qb.getManyAndCount = vi.fn(async () => resultados.paginaCampanas ?? [[], 0]);
  qb.getRawOne = vi.fn(async () => resultados.suma);
  qb.getRawMany = vi.fn(async () => {
    const tipo = selects.shift() ?? 'anios';
    return (tipo === 'meses'
      ? (resultados.meses ?? [])
      : (resultados.anios ?? [])
    ).map((valor) => ({ valor }));
  });
  return { qb, llamadas };
}

describe('CampanasAdminService', () => {
  const find = vi.fn();
  const createQueryBuilder = vi.fn();
  const eliminarFotos = vi.fn(async () => undefined);
  const findFotosTransaccion = vi.fn(async () => [] as unknown[]);
  const eliminarArchivo = vi.fn(async () => undefined);
  const findOne = vi.fn();
  const findOneTransaccion = vi.fn();
  const crear = vi.fn((datos: Partial<Campana>) =>
    crearCampana({ ...datos, id: CAMPANA_ID }),
  );
  const guardar = vi.fn(async (campana: Campana) => campana);
  const crearAuditoria = vi.fn((datos: Partial<Auditoria>) => datos);
  const guardarAuditoria = vi.fn(async (datos: Partial<Auditoria>) => datos);

  const manager = {
    getRepository: vi.fn((entidad: unknown) =>
      entidad === Campana
        ? {
            findOne: findOneTransaccion,
            create: crear,
            save: guardar,
          }
        : entidad === FotoCampana
          ? { find: findFotosTransaccion, delete: eliminarFotos }
          : { create: crearAuditoria, save: guardarAuditoria },
    ),
  } as unknown as EntityManager;
  const transaction = vi.fn(
    async (
      _aislamiento: string,
      operacion: (entityManager: EntityManager) => Promise<unknown>,
    ) => operacion(manager),
  );

  const findFotos = vi.fn(async () => [] as unknown[]);
  const obtenerUrlPublica = vi.fn((ruta: string) => `https://fotos/${ruta}`);
  const alIngles = vi.fn(async () => null as string | null);

  const servicio = new CampanasAdminService(
    { find, findOne, createQueryBuilder } as unknown as Repository<Campana>,
    { transaction } as unknown as DataSource,
    { find: findFotos } as unknown as Repository<FotoCampana>,
    {
      obtenerUrlPublica,
      eliminar: eliminarArchivo,
    } as unknown as StorageService,
    { alIngles } as unknown as TraduccionMyMemoryService,
  );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('crea la campaña con el administrador como responsable y la audita', async () => {
    const resultado = await servicio.crear(entrada, ADMIN_ID);

    expect(resultado).toMatchObject({
      id: CAMPANA_ID,
      tituloEs: 'Campaña Villa Adela',
      lugar: 'Villa Adela, El Alto',
      fecha: '2026-11-21',
      estado: 'publicada',
    });
    expect(resultado).not.toHaveProperty('creadoPorId');
    expect(crear).toHaveBeenCalledWith(
      expect.objectContaining({
        creadoPorId: ADMIN_ID,
        actualizadoPorId: ADMIN_ID,
      }),
    );
    expect(crearAuditoria).toHaveBeenCalledWith(
      expect.objectContaining({
        administradorId: ADMIN_ID,
        tabla: 'campanas',
        registroId: CAMPANA_ID,
        accion: 'INSERT',
        datosAntes: null,
      }),
    );
  });

  it('traduce título y descripción cuando el inglés no viene en la petición', async () => {
    alIngles.mockImplementation(async (texto: string) => `EN ${texto}`);
    const { tituloEn: _titulo, descripcionEn: _descripcion, ...sinIngles } = entrada;

    await servicio.crear(sinIngles, ADMIN_ID);

    expect(alIngles).toHaveBeenCalledWith('Campaña Villa Adela');
    expect(alIngles).toHaveBeenCalledWith('Esterilización gratuita');
    expect(crear).toHaveBeenCalledWith(
      expect.objectContaining({
        tituloEn: 'EN Campaña Villa Adela',
        descripcionEn: 'EN Esterilización gratuita',
      }),
    );
  });

  it('conserva el inglés si el español no cambió', async () => {
    findOneTransaccion.mockResolvedValue(
      crearCampana({
        tituloEs: entrada.tituloEs,
        tituloEn: 'Already translated',
        descripcionEs: entrada.descripcionEs,
        descripcionEn: 'Free sterilization',
      }),
    );
    const { tituloEn: _titulo, descripcionEn: _descripcion, ...sinIngles } = entrada;

    await servicio.actualizar(CAMPANA_ID, sinIngles, ADMIN_ID);

    expect(alIngles).not.toHaveBeenCalled();
    expect(guardar.mock.calls[0][0]).toMatchObject({
      tituloEn: 'Already translated',
      descripcionEn: 'Free sterilization',
    });
  });

  it('actualiza solo los campos editables y conserva cifras y autor original', async () => {
    findOneTransaccion.mockResolvedValue(crearCampana());

    await servicio.actualizar(CAMPANA_ID, entrada, ADMIN_ID);

    const guardada = guardar.mock.calls[0][0];
    expect(guardada).toMatchObject({
      tituloEs: 'Campaña Villa Adela',
      estado: 'publicada',
      perrosMachos: 3,
      gatosHembras: 2,
      creadoPorId: OTRO_ADMIN,
      actualizadoPorId: ADMIN_ID,
    });
    expect(crearAuditoria).toHaveBeenCalledWith(
      expect.objectContaining({
        accion: 'UPDATE',
        camposModificados: expect.arrayContaining([
          'titulo_es',
          'lugar',
          'fecha',
          'estado',
          'actualizado_por',
        ]),
        datosAntes: expect.objectContaining({ estado: 'borrador' }),
        datosDespues: expect.objectContaining({ estado: 'publicada' }),
      }),
    );
    expect(crearAuditoria.mock.calls[0][0].camposModificados).not.toContain(
      'creado_por',
    );
  });

  it('actualiza los contadores cuando se envían y los audita', async () => {
    findOneTransaccion.mockResolvedValue(crearCampana());

    await servicio.actualizar(
      CAMPANA_ID,
      { ...entrada, perrosMachos: 12, perrosHembras: 0, gatosHembras: 15 },
      ADMIN_ID,
    );

    expect(guardar.mock.calls[0][0]).toMatchObject({
      perrosMachos: 12,
      perrosHembras: 0,
      gatosMachos: 1,
      gatosHembras: 15,
    });
    expect(crearAuditoria.mock.calls[0][0].camposModificados).toEqual(
      expect.arrayContaining([
        'perros_machos',
        'perros_hembras',
        'gatos_hembras',
      ]),
    );
    expect(crearAuditoria.mock.calls[0][0].camposModificados).not.toContain(
      'gatos_machos',
    );
  });

  it('responde 404 al actualizar una campaña inexistente', async () => {
    findOneTransaccion.mockResolvedValue(null);

    await expect(
      servicio.actualizar(CAMPANA_ID, entrada, ADMIN_ID),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(guardar).not.toHaveBeenCalled();
  });

  it('no permite editar una campaña cerrada', async () => {
    findOneTransaccion.mockResolvedValue(crearCampana({ estado: 'cerrada' }));

    await expect(
      servicio.actualizar(CAMPANA_ID, entrada, ADMIN_ID),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(guardar).not.toHaveBeenCalled();
  });

  it('cierra una campaña publicada una sola vez y la audita', async () => {
    findOneTransaccion.mockResolvedValue(crearCampana({ estado: 'publicada' }));

    const resultado = await servicio.cerrar(CAMPANA_ID, ADMIN_ID);

    expect(resultado).toMatchObject({ estado: 'cerrada', esHistorico: false });
    expect(guardar.mock.calls[0][0]).toMatchObject({
      estado: 'cerrada',
      esHistorico: false,
      actualizadoPorId: ADMIN_ID,
    });
    expect(crearAuditoria.mock.calls[0][0]).toMatchObject({
      administradorId: ADMIN_ID,
      registroId: CAMPANA_ID,
      accion: 'UPDATE',
      camposModificados: expect.arrayContaining(['estado']),
      datosAntes: expect.objectContaining({ estado: 'publicada' }),
      datosDespues: expect.objectContaining({
        estado: 'cerrada',
        es_historico: false,
      }),
    });
  });

  it.each(['borrador', 'cerrada'] as const)(
    'no permite cerrar una campaña en estado %s',
    async (estado) => {
      findOneTransaccion.mockResolvedValue(crearCampana({ estado }));

      await expect(servicio.cerrar(CAMPANA_ID, ADMIN_ID)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(guardar).not.toHaveBeenCalled();
      expect(guardarAuditoria).not.toHaveBeenCalled();
    },
  );

  it('corrige por reemplazo las cifras cerradas y audita antes y después', async () => {
    findOneTransaccion.mockResolvedValue(
      crearCampana({ estado: 'cerrada', esHistorico: false }),
    );

    const resultado = await servicio.corregirCifras(
      CAMPANA_ID,
      { perrosMachos: 6, perrosHembras: 7, gatosMachos: 3, gatosHembras: 5 },
      ADMIN_ID,
    );

    expect(resultado.totales).toEqual({
      perros: 13,
      gatos: 8,
      machos: 9,
      hembras: 12,
      total: 21,
    });
    expect(guardar.mock.calls[0][0]).toMatchObject({
      estado: 'cerrada',
      esHistorico: false,
      perrosMachos: 6,
      perrosHembras: 7,
      gatosMachos: 3,
      gatosHembras: 5,
    });
    expect(crearAuditoria.mock.calls[0][0]).toMatchObject({
      administradorId: ADMIN_ID,
      accion: 'UPDATE',
      camposModificados: expect.arrayContaining([
        'perros_machos',
        'perros_hembras',
        'gatos_machos',
        'gatos_hembras',
      ]),
      datosAntes: expect.objectContaining({ perros_machos: 3 }),
      datosDespues: expect.objectContaining({ perros_machos: 6 }),
    });
  });

  it('no permite corregir cifras de campañas no cerradas', async () => {
    findOneTransaccion.mockResolvedValue(crearCampana({ estado: 'publicada' }));

    await expect(
      servicio.corregirCifras(
        CAMPANA_ID,
        { perrosMachos: 6, perrosHembras: 4, gatosMachos: 3, gatosHembras: 2 },
        ADMIN_ID,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(guardar).not.toHaveBeenCalled();
  });

  it('traduce una restricción CHECK de PostgreSQL en 400', async () => {
    guardar.mockRejectedValueOnce(
      new QueryFailedError(
        'insert',
        [],
        Object.assign(new Error('check'), { code: '23514' }),
      ),
    );

    await expect(servicio.crear(entrada, ADMIN_ID)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('no deja la campaña sin auditoría: si falla la auditoría responde 503', async () => {
    guardarAuditoria.mockRejectedValueOnce(new Error('auditoría caída'));

    await expect(servicio.crear(entrada, ADMIN_ID)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('calcula los totales agregados a partir de los cuatro contadores', async () => {
    findOne.mockResolvedValue(
      crearCampana({
        perrosMachos: 12,
        perrosHembras: 20,
        gatosMachos: 8,
        gatosHembras: 15,
      }),
    );

    const resultado = await servicio.obtener(CAMPANA_ID);

    expect(resultado).toMatchObject({
      perrosMachos: 12,
      perrosHembras: 20,
      gatosMachos: 8,
      gatosHembras: 15,
      totales: { perros: 32, gatos: 23, machos: 20, hembras: 35, total: 55 },
    });
  });

  it('devuelve totales en cero para una campaña sin contadores', async () => {
    findOne.mockResolvedValue(
      crearCampana({
        perrosMachos: 0,
        perrosHembras: 0,
        gatosMachos: 0,
        gatosHembras: 0,
      }),
    );

    const resultado = await servicio.obtener(CAMPANA_ID);

    expect(resultado.totales).toEqual({
      perros: 0,
      gatos: 0,
      machos: 0,
      hembras: 0,
      total: 0,
    });
  });

  it('suma las cifras de un mes y consulta el rango completo del mes', async () => {
    find.mockResolvedValue([
      crearCampana({
        perrosMachos: 1,
        perrosHembras: 2,
        gatosMachos: 3,
        gatosHembras: 4,
      }),
      crearCampana({
        perrosMachos: 10,
        perrosHembras: 0,
        gatosMachos: 0,
        gatosHembras: 5,
      }),
    ]);

    const resultado = await servicio.consultarCifras({ anio: 2026, mes: 2 });

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          fecha: Between('2026-02-01', '2026-02-28'),
          eliminadoEn: IsNull(),
        },
      }),
    );
    expect(resultado.periodo).toEqual({ anio: 2026, mes: 2 });
    expect(resultado.totales).toEqual({
      perros: 13,
      gatos: 12,
      machos: 14,
      hembras: 11,
      total: 25,
    });
    expect(resultado.campanas).toHaveLength(2);
  });

  it('consulta el año completo y filtra por estado cuando se indica', async () => {
    find.mockResolvedValue([]);

    const resultado = await servicio.consultarCifras({
      anio: 2028,
      estado: 'cerrada',
    });

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          fecha: Between('2028-01-01', '2028-12-31'),
          eliminadoEn: IsNull(),
          estado: 'cerrada',
        },
      }),
    );
    expect(resultado.periodo).toEqual({ anio: 2028, mes: null });
    expect(resultado.totales.total).toBe(0);
    expect(resultado.campanas).toEqual([]);
  });

  it('usa 29 días en febrero de un año bisiesto', async () => {
    find.mockResolvedValue([]);
    await servicio.consultarCifras({ anio: 2028, mes: 2 });
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          fecha: Between('2028-02-01', '2028-02-29'),
          eliminadoEn: IsNull(),
        },
      }),
    );
  });

  it('no expone detalles de PostgreSQL al consultar cifras', async () => {
    find.mockRejectedValue(new Error('conexión rechazada'));
    await expect(
      servicio.consultarCifras({ anio: 2026 }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('los totales por especie y por sexo suman lo mismo en el límite máximo', async () => {
    findOne.mockResolvedValue(
      crearCampana({
        perrosMachos: 100000,
        perrosHembras: 100000,
        gatosMachos: 100000,
        gatosHembras: 100000,
      }),
    );
    const { totales } = await servicio.obtener(CAMPANA_ID);
    expect(totales.perros + totales.gatos).toBe(totales.total);
    expect(totales.machos + totales.hembras).toBe(totales.total);
    expect(totales.total).toBe(400000);
  });

  it('responde 404 al obtener una campaña inexistente', async () => {
    findOne.mockResolvedValue(null);

    await expect(servicio.obtener(CAMPANA_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('no expone detalles de PostgreSQL al listar', async () => {
    createQueryBuilder.mockImplementation(() => {
      throw new Error('host secreto');
    });

    await expect(servicio.listar()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('pagina con 10 por página por defecto e incluye cifras, años y meses del filtro', async () => {
    const { qb, llamadas } = crearQb({
      paginaCampanas: [[crearCampana()], 23],
      suma: {
        perrosMachos: '30',
        perrosHembras: '40',
        gatosMachos: '10',
        gatosHembras: 20,
      },
      anios: [2026, 2025],
      meses: [3, 11],
    });
    createQueryBuilder.mockReturnValue(qb);

    const pagina = await servicio.listar({ pagina: 3 });

    expect(llamadas).toContainEqual({ metodo: 'offset', args: [20] });
    expect(llamadas).toContainEqual({ metodo: 'limit', args: [10] });
    expect(pagina).toMatchObject({
      total: 23,
      pagina: 3,
      limite: 10,
      totalPaginas: 3,
      anios: [2026, 2025],
      meses: [3, 11],
      contadores: {
        perrosMachos: 30,
        perrosHembras: 40,
        gatosMachos: 10,
        gatosHembras: 20,
      },
      totales: { perros: 70, gatos: 30, machos: 40, hembras: 60, total: 100 },
    });
    expect(pagina.items).toHaveLength(1);
  });

  it('filtra por año y mes en la base de datos', async () => {
    const { qb, llamadas } = crearQb({});
    createQueryBuilder.mockReturnValue(qb);

    await servicio.listar({ anio: 2026, mes: 11, limite: 5 });

    expect(llamadas).toContainEqual({
      metodo: 'andWhere',
      args: ['EXTRACT(YEAR FROM c.fecha) = :anio', { anio: 2026 }],
    });
    expect(llamadas).toContainEqual({
      metodo: 'andWhere',
      args: ['EXTRACT(MONTH FROM c.fecha) = :mes', { mes: 11 }],
    });
    expect(llamadas).toContainEqual({ metodo: 'limit', args: [5] });
  });

  it('busca en título y lugar sin tildes y exige todas las palabras', async () => {
    const { qb, llamadas } = crearQb({});
    createQueryBuilder.mockReturnValue(qb);

    await servicio.listar({ q: 'Satélite alto' });

    expect(llamadas).toContainEqual({
      metodo: 'andWhere',
      args: [
        expect.stringContaining('c.tituloEs'),
        { q0: 'satelite' },
      ],
    });
    expect(llamadas).toContainEqual({
      metodo: 'andWhere',
      args: [expect.stringContaining('c.lugar'), { q1: 'alto' }],
    });
  });

  it('sin resultados devuelve una sola página y ceros', async () => {
    const { qb } = crearQb({ suma: {} });
    createQueryBuilder.mockReturnValue(qb);

    const pagina = await servicio.listar();

    expect(pagina).toMatchObject({
      items: [],
      total: 0,
      totalPaginas: 1,
      totales: { total: 0 },
    });
  });

  it('incluye las fotos de cada campaña, en orden, con una sola consulta', async () => {
    const otraId = '33333333-3333-3333-3333-333333333333';
    const { qb } = crearQb({
      paginaCampanas: [
        [crearCampana(), crearCampana({ id: otraId, tituloEs: 'Sin fotos' })],
        2,
      ],
    });
    createQueryBuilder.mockReturnValue(qb);
    findFotos.mockResolvedValue([
      { id: 'f1', campanaId: CAMPANA_ID, ruta: 'c/1.webp', orden: 1 },
      { id: 'f2', campanaId: CAMPANA_ID, ruta: 'c/2.webp', orden: 2 },
    ]);

    const { items } = await servicio.listar();

    expect(findFotos).toHaveBeenCalledTimes(1);
    expect(items[0].fotos).toEqual([
      { id: 'f1', url: 'https://fotos/c/1.webp', orden: 1 },
      { id: 'f2', url: 'https://fotos/c/2.webp', orden: 2 },
    ]);
    expect(items[1].fotos).toEqual([]);
  });

  describe('eliminar', () => {
    it('la marca como eliminada (borrado lógico), la audita y limpia sus fotos', async () => {
      findOneTransaccion.mockResolvedValue(crearCampana());
      findFotosTransaccion.mockResolvedValue([
        { ruta: 'campanas/a.webp' },
        { ruta: 'campanas/b.webp' },
      ]);

      await servicio.eliminar(CAMPANA_ID, ADMIN_ID);

      expect(crearAuditoria).toHaveBeenCalledWith(
        expect.objectContaining({
          administradorId: ADMIN_ID,
          tabla: 'campanas',
          registroId: CAMPANA_ID,
          accion: 'DELETE',
          datosDespues: null,
        }),
      );
      expect(guardar).toHaveBeenCalledWith(
        expect.objectContaining({
          id: CAMPANA_ID,
          eliminadoPorId: ADMIN_ID,
          eliminadoEn: expect.any(Date),
        }),
      );
      expect(eliminarFotos).toHaveBeenCalledWith({ campanaId: CAMPANA_ID });
      expect(eliminarArchivo).toHaveBeenCalledWith('campanas/a.webp');
      expect(eliminarArchivo).toHaveBeenCalledWith('campanas/b.webp');
    });

    it('responde 404 si la campaña no existe', async () => {
      findOneTransaccion.mockResolvedValue(null);

      await expect(
        servicio.eliminar(CAMPANA_ID, ADMIN_ID),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(guardar).not.toHaveBeenCalled();
    });

    it('rechaza eliminar una campaña cerrada', async () => {
      findOneTransaccion.mockResolvedValue(crearCampana({ estado: 'cerrada' }));

      await expect(
        servicio.eliminar(CAMPANA_ID, ADMIN_ID),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(guardar).not.toHaveBeenCalled();
    });

    it('rechaza eliminar la campaña histórica', async () => {
      findOneTransaccion.mockResolvedValue(
        crearCampana({ esHistorico: true, estado: 'publicada' }),
      );

      await expect(
        servicio.eliminar(CAMPANA_ID, ADMIN_ID),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(guardar).not.toHaveBeenCalled();
    });

    it('no revierte el borrado si Storage falla', async () => {
      findOneTransaccion.mockResolvedValue(crearCampana());
      findFotosTransaccion.mockResolvedValue([{ ruta: 'campanas/a.webp' }]);
      eliminarArchivo.mockRejectedValueOnce(new Error('storage'));

      await expect(
        servicio.eliminar(CAMPANA_ID, ADMIN_ID),
      ).resolves.toBeUndefined();
      expect(guardar).toHaveBeenCalled();
    });

    it('responde 503 sin detalles si la base de datos falla', async () => {
      findOneTransaccion.mockRejectedValue(new Error('host secreto'));

      await expect(
        servicio.eliminar(CAMPANA_ID, ADMIN_ID),
      ).rejects.toBeInstanceOf(ServiceUnavailableException);
    });
  });

  it('devuelve las fotos de una campaña al obtenerla', async () => {
    findOne.mockResolvedValue(crearCampana());
    findFotos.mockResolvedValue([
      { id: 'f1', campanaId: CAMPANA_ID, ruta: 'c/1.webp', orden: 1 },
    ]);

    const campana = await servicio.obtener(CAMPANA_ID);

    expect(campana.fotos).toEqual([
      { id: 'f1', url: 'https://fotos/c/1.webp', orden: 1 },
    ]);
  });

  it('responde la campaña actualizada aunque falle la consulta de fotos', async () => {
    findOneTransaccion.mockResolvedValue(crearCampana());
    findFotos.mockRejectedValue(new Error('storage caído'));

    const campana = await servicio.actualizar(CAMPANA_ID, entrada, ADMIN_ID);

    expect(campana.id).toBe(CAMPANA_ID);
    expect(campana.fotos).toEqual([]);
  });

  describe('cerrar y reabrir', () => {
    const publicada = () =>
      crearCampana({
        estado: 'publicada',
        lugar: 'Villa Adela, El Alto',
        fecha: '2026-11-21',
      });

    it('cierra una campaña publicada y la audita', async () => {
      findOneTransaccion.mockResolvedValue(publicada());

      const resultado = await servicio.cerrar(CAMPANA_ID, ADMIN_ID);

      expect(resultado.estado).toBe('cerrada');
      expect(guardar.mock.calls[0][0]).toMatchObject({
        estado: 'cerrada',
        actualizadoPorId: ADMIN_ID,
      });
      expect(crearAuditoria).toHaveBeenCalledWith(
        expect.objectContaining({
          accion: 'UPDATE',
          registroId: CAMPANA_ID,
          camposModificados: expect.arrayContaining(['estado']),
        }),
      );
    });

    it('no cierra un borrador', async () => {
      findOneTransaccion.mockResolvedValue(crearCampana());

      await expect(servicio.cerrar(CAMPANA_ID, ADMIN_ID)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(guardar).not.toHaveBeenCalled();
    });

    it('no vuelve a cerrar una campaña ya cerrada', async () => {
      findOneTransaccion.mockResolvedValue(crearCampana({ estado: 'cerrada' }));

      await expect(servicio.cerrar(CAMPANA_ID, ADMIN_ID)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(guardar).not.toHaveBeenCalled();
    });

    it('exige al menos una esterilización para cerrar', async () => {
      findOneTransaccion.mockResolvedValue(
        Object.assign(publicada(), {
          perrosMachos: 0,
          perrosHembras: 0,
          gatosMachos: 0,
          gatosHembras: 0,
        }),
      );

      await expect(servicio.cerrar(CAMPANA_ID, ADMIN_ID)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(guardar).not.toHaveBeenCalled();
    });

    it('responde 404 al cerrar una campaña inexistente', async () => {
      findOneTransaccion.mockResolvedValue(null);

      await expect(servicio.cerrar(CAMPANA_ID, ADMIN_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('reabre una campaña cerrada dejándola publicada', async () => {
      findOneTransaccion.mockResolvedValue(
        crearCampana({
          estado: 'cerrada',
          lugar: 'Villa Adela, El Alto',
          fecha: '2026-11-21',
        }),
      );

      const resultado = await servicio.reabrir(CAMPANA_ID, ADMIN_ID);

      expect(resultado.estado).toBe('publicada');
      expect(guardar.mock.calls[0][0]).toMatchObject({ estado: 'publicada' });
    });

    it('no reabre una campaña que no está cerrada', async () => {
      findOneTransaccion.mockResolvedValue(publicada());

      await expect(
        servicio.reabrir(CAMPANA_ID, ADMIN_ID),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(guardar).not.toHaveBeenCalled();
    });

    it('no reabre la campaña histórica', async () => {
      findOneTransaccion.mockResolvedValue(
        crearCampana({ estado: 'cerrada', esHistorico: true }),
      );

      await expect(
        servicio.reabrir(CAMPANA_ID, ADMIN_ID),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(guardar).not.toHaveBeenCalled();
    });
  });
});
