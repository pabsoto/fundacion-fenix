import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApplication } from '../src/config/configure-application.js';
import {
  configureSwagger,
  OPENAPI_JSON_PATH,
  SWAGGER_UI_PATH,
} from '../src/config/swagger.js';

describe('application bootstrap (e2e)', () => {
  let app: INestApplication<App>;
  const databaseQuery = vi.fn().mockResolvedValue([{ '?column?': 1 }]);

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(getDataSourceToken())
      .useValue({
        destroy: vi.fn().mockResolvedValue(undefined),
        entityMetadatas: [],
        getRepository: vi.fn(),
        isInitialized: true,
        options: { type: 'postgres' },
        query: databaseQuery,
      })
      .compile();

    app = moduleFixture.createNestApplication();
    configureApplication(app, app.get(ConfigService));
    configureSwagger(app, app.get(ConfigService));
    await app.init();
  });

  it('reports application health under the global prefix', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200);

    expect(response.body).toMatchObject({ status: 'ok', database: 'up' });
    expect(new Date(response.body.timestamp).toString()).not.toBe(
      'Invalid Date',
    );
  });

  it('returns a generated x-request-id header', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200);

    expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('echoes a valid incoming x-request-id and replaces an invalid one', async () => {
    const valido = await request(app.getHttpServer())
      .get('/api/health')
      .set('x-request-id', 'trazado-123');
    const invalido = await request(app.getHttpServer())
      .get('/api/health')
      .set('x-request-id', 'id con espacios');

    expect(valido.headers['x-request-id']).toBe('trazado-123');
    expect(invalido.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('reports service unavailable without exposing database error details', async () => {
    databaseQuery.mockRejectedValueOnce(
      new Error('secret internal database connection detail'),
    );

    const response = await request(app.getHttpServer())
      .get('/api/health')
      .expect(503);

    expect(response.body).toMatchObject({
      status: 'error',
      database: 'down',
    });
    expect(JSON.stringify(response.body)).not.toContain('secret');
  });

  it('uses the consistent error response', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/no-existe')
      .expect(404);

    expect(response.body).toMatchObject({
      statusCode: 404,
      path: '/api/no-existe',
    });
    expect(response.body.message).toBeTypeOf('string');
  });

  it('allows credentials only for a configured origin', async () => {
    await request(app.getHttpServer())
      .get('/api/health')
      .set('Origin', 'http://localhost:5173')
      .expect('Access-Control-Allow-Origin', 'http://localhost:5173')
      .expect('Access-Control-Allow-Credentials', 'true')
      .expect(200);

    const rejectedOrigin = await request(app.getHttpServer())
      .get('/api/health')
      .set('Origin', 'https://example.invalid')
      .expect(200);

    expect(
      rejectedOrigin.headers['access-control-allow-origin'],
    ).toBeUndefined();
  });

  it('serves Swagger UI and a complete OpenAPI document in development', async () => {
    await request(app.getHttpServer())
      .get(`/${SWAGGER_UI_PATH}`)
      .expect(200)
      .expect('Content-Type', /text\/html/);

    const response = await request(app.getHttpServer())
      .get(`/${OPENAPI_JSON_PATH}`)
      .expect(200)
      .expect('Content-Type', /json/);

    const document = response.body as {
      openapi: string;
      paths: Record<string, Record<string, unknown>>;
      components: { securitySchemes: Record<string, unknown> };
    };
    expect(document.openapi).toMatch(/^3\./);
    expect(Object.keys(document.paths).sort()).toEqual(
      [
        '/api/admin/animales',
        '/api/admin/animales/exportar',
        '/api/admin/animales/{id}',
        '/api/admin/animales/{id}/fotos/{tipo}',
        '/api/admin/campanas',
        '/api/admin/campanas/cifras',
        '/api/admin/campanas/exportar',
        '/api/admin/campanas/{id}',
        '/api/admin/campanas/{id}/cerrar',
        '/api/admin/campanas/{id}/cifras',
        '/api/admin/campanas/{id}/fotos',
        '/api/admin/campanas/{id}/fotos/orden',
        '/api/admin/campanas/{id}/fotos/{fotoId}',
        '/api/admin/campanas/{id}/reabrir',
        '/api/admin/canales',
        '/api/admin/canales/{tipo}',
        '/api/admin/contenido',
        '/api/admin/contenido/{clave}',
        '/api/admin/contenido/{clave}/imagen',
        '/api/admin/historias',
        '/api/admin/historias/orden',
        '/api/admin/historias/{id}',
        '/api/admin/historias/{id}/foto',
        '/api/admin/resumen',
        '/api/admin/donaciones',
        '/api/admin/donaciones/qr',
        '/api/admin/health',
        '/api/admin/traduccion',
        '/api/auth/google',
        '/api/auth/google/callback',
        '/api/auth/logout',
        '/api/auth/me',
        '/api/health',
        '/api/public/campanas',
        '/api/public/campanas/{id}',
        '/api/public/contactos',
        '/api/public/donaciones',
        '/api/public/estadisticas',
        '/api/public/historias',
        '/api/public/institucional',
      ].sort(),
    );
    expect(document.paths['/api/admin/animales']).toHaveProperty('get');
    expect(document.paths['/api/admin/animales']).toHaveProperty('post');
    expect(document.paths['/api/admin/animales/{id}']).toHaveProperty('put');
    expect(document.paths['/api/admin/animales/{id}']).toHaveProperty('delete');
    expect(
      document.paths['/api/admin/animales/{id}/fotos/{tipo}'],
    ).toHaveProperty('delete');
    expect(
      document.paths['/api/admin/campanas/{id}/fotos/orden'],
    ).toHaveProperty('put');
    expect(
      document.paths['/api/admin/campanas/{id}/fotos/{fotoId}'],
    ).toHaveProperty('delete');
    expect(document.paths['/api/admin/resumen']).toHaveProperty('get');
    expect(document.paths['/api/admin/animales/{id}']).toHaveProperty('get');
    expect(
      document.paths['/api/admin/animales/{id}/fotos/{tipo}'],
    ).toHaveProperty('get');
    expect(
      document.paths['/api/admin/animales/{id}/fotos/{tipo}'],
    ).toHaveProperty('post');
    expect(document.paths['/api/admin/campanas']).toHaveProperty('get');
    expect(document.paths['/api/admin/campanas']).toHaveProperty('post');
    expect(document.paths['/api/admin/campanas/{id}']).toHaveProperty('get');
    expect(document.paths['/api/admin/campanas/{id}']).toHaveProperty('put');
    expect(document.paths['/api/admin/campanas/{id}']).toHaveProperty('delete');
    expect(document.paths['/api/admin/campanas/{id}/cerrar']).toHaveProperty(
      'post',
    );
    expect(document.paths['/api/admin/campanas/{id}/reabrir']).toHaveProperty(
      'post',
    );
    expect(document.paths['/api/public/campanas/{id}']).toHaveProperty('get');
    expect(document.paths['/api/public/historias']).toHaveProperty('get');
    expect(document.paths['/api/admin/contenido']).toHaveProperty('get');
    expect(document.paths['/api/admin/contenido/{clave}']).toHaveProperty(
      'put',
    );
    expect(document.paths['/api/admin/contenido/{clave}/imagen']).toHaveProperty(
      'post',
    );
    expect(document.paths['/api/admin/canales']).toHaveProperty('get');
    expect(document.paths['/api/admin/canales/{tipo}']).toHaveProperty('put');
    expect(document.paths['/api/admin/historias']).toHaveProperty('get');
    expect(document.paths['/api/admin/historias']).toHaveProperty('post');
    expect(document.paths['/api/admin/historias/orden']).toHaveProperty('put');
    expect(document.paths['/api/admin/historias/{id}']).toHaveProperty('put');
    expect(document.paths['/api/admin/historias/{id}']).toHaveProperty(
      'delete',
    );
    expect(document.paths['/api/admin/historias/{id}/foto']).toHaveProperty(
      'post',
    );
    expect(document.paths['/api/admin/donaciones']).toHaveProperty('get');
    expect(document.paths['/api/admin/donaciones']).toHaveProperty('put');
    expect(document.paths['/api/admin/donaciones']).toHaveProperty('delete');
    expect(document.paths['/api/admin/donaciones/qr']).toHaveProperty('post');
    expect(document.paths['/api/admin/donaciones/qr']).toHaveProperty('delete');
    expect(document.components.securitySchemes).toMatchObject({
      cookieAuth: { type: 'apiKey', in: 'cookie' },
      csrfToken: {
        type: 'apiKey',
        in: 'header',
        name: 'X-CSRF-Token',
      },
    });
    expect(document.paths['/api/admin/donaciones'].put).toMatchObject({
      security: [{ cookieAuth: [], csrfToken: [] }],
    });
    expect(document.paths['/api/public/donaciones'].get).not.toHaveProperty(
      'security',
    );
  });

  afterAll(async () => {
    await app.close();
  });
});
