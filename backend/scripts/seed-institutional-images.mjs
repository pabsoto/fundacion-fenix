import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import pg from 'pg';

const backendRoot = path.resolve(import.meta.dirname, '..');
const repositoryRoot = path.resolve(backendRoot, '..');
const imagesDir = path.join(repositoryRoot, 'frontend', 'public', 'images');

/** Las mismas fotos fijas que hoy muestra la landing si el bloque no tiene imagen. */
const FOTOS = [
  ['hero_principal', 'hero-perros.jpg'],
  ['quienes_somos_fundadora', 'fundadora-con-perrito.jpg'],
  ['quienes_somos_fenix', 'gatito-rescatado.jpg'],
  ['pilar_rehabilitacion', 'pilar-rehabilitacion.jpg'],
  ['pilar_educacion', 'pilar-educacion.jpg'],
  ['pilar_esterilizacion', 'pilar-esterilizacion.jpg'],
  ['programa_encabezado', 'programa-por-menos-de-ellos-sufriendo.jpg'],
  ['financiamiento_intro', 'jornada-en-comunidad.jpg'],
];

function readEnv() {
  return Object.fromEntries(
    fs
      .readFileSync(path.join(backendRoot, '.env'), 'utf8')
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith('#') && line.includes('='))
      .map((line) => {
        const separator = line.indexOf('=');
        return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
      }),
  );
}

const env = readEnv();
const storage = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
});
const bucket = env.SUPABASE_STORAGE_BUCKET;
const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  ssl: {
    ca: fs.readFileSync(env.DATABASE_CA_CERT_PATH, 'utf8'),
    rejectUnauthorized: true,
  },
  max: 1,
});

const client = await pool.connect();
const resultado = [];
try {
  for (const [clave, archivo] of FOTOS) {
    const actual = await client.query(
      'select imagen_ruta from public.contenido_institucional where clave = $1',
      [clave],
    );
    if (actual.rowCount !== 1) {
      resultado.push({ clave, estado: 'sin-bloque' });
      continue;
    }
    if (actual.rows[0].imagen_ruta) {
      resultado.push({ clave, estado: 'ya-tenia-imagen' });
      continue;
    }

    const ruta = `contenido/${clave}/${randomUUID()}.jpg`;
    const contenido = fs.readFileSync(path.join(imagesDir, archivo));
    const subida = await storage.storage.from(bucket).upload(ruta, contenido, {
      cacheControl: '31536000',
      contentType: 'image/jpeg',
      upsert: false,
    });
    if (subida.error) {
      throw new Error(`No se pudo subir la foto de ${clave}: ${subida.error.message}`);
    }

    const guardada = await client.query(
      `update public.contenido_institucional
          set imagen_ruta = $1, actualizado_en = now()
        where clave = $2 and imagen_ruta is null
        returning clave`,
      [ruta, clave],
    );
    if (guardada.rowCount !== 1) {
      await storage.storage.from(bucket).remove([ruta]);
      resultado.push({ clave, estado: 'omitida' });
      continue;
    }
    resultado.push({ clave, estado: 'guardada' });
  }
} finally {
  client.release();
  await pool.end();
}

console.log(JSON.stringify(resultado, null, 2));
