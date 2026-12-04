import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Elimina `campana_fotos`, la tabla de fotos de campaña del esquema base que
 * quedó en desuso cuando se creó `fotos_campana` (1731000000000). El backend
 * solo lee y escribe `fotos_campana`.
 *
 * Por seguridad no borra nada si `campana_fotos` tiene filas: en ese caso la
 * migración falla y hay que revisar esos datos a mano.
 */
export class EliminarTablaCampanaFotos1737000000000 implements MigrationInterface {
  name = 'EliminarTablaCampanaFotos1737000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      DECLARE
        con_filas boolean;
      BEGIN
        IF to_regclass('public.campana_fotos') IS NOT NULL THEN
          SELECT EXISTS (SELECT 1 FROM public.campana_fotos) INTO con_filas;
          IF con_filas THEN
            RAISE EXCEPTION 'La tabla campana_fotos contiene datos; no se puede eliminar';
          END IF;
        END IF;
      END
      $$
    `);
    await queryRunner.query('DROP TABLE IF EXISTS public.campana_fotos');
  }

  /** Vuelve a crear la tabla vacía, igual que en el esquema base. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.campana_fotos (
        id           uuid        NOT NULL DEFAULT gen_random_uuid(),
        campana_id   uuid        NOT NULL,
        ruta_archivo text        NOT NULL,
        pie_es       text,
        pie_en       text,
        orden        integer     NOT NULL DEFAULT 0,
        creado_en    timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT campana_fotos_pkey PRIMARY KEY (id),
        CONSTRAINT campana_fotos_campana_id_fkey FOREIGN KEY (campana_id)
          REFERENCES public.campanas (id) ON DELETE CASCADE,
        CONSTRAINT ck_campana_fotos_orden CHECK (orden >= 0)
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS ix_campana_fotos_campana
        ON public.campana_fotos (campana_id, orden)
    `);
    await queryRunner.query(
      'ALTER TABLE public.campana_fotos ENABLE ROW LEVEL SECURITY',
    );
    await queryRunner.query('REVOKE ALL ON public.campana_fotos FROM PUBLIC');
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
          EXECUTE 'REVOKE ALL ON public.campana_fotos FROM anon';
        END IF;

        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
          EXECUTE 'REVOKE ALL ON public.campana_fotos FROM authenticated';
        END IF;
      END
      $$
    `);
  }
}
