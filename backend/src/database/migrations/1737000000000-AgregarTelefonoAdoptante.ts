import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Teléfono opcional del adoptante.
 *
 * En algunos entornos la columna ya se creó a mano: `IF NOT EXISTS` no la
 * duplica. No hay CHECK de formato (tampoco lo tienen el nombre, la
 * dirección ni el teléfono de donaciones); el formato vive en el DTO.
 * Sí entra en `ck_animales_datos_adopcion`, igual que la dirección.
 */
export class AgregarTelefonoAdoptante1737000000000 implements MigrationInterface {
  name = 'AgregarTelefonoAdoptante1737000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.animales
        ADD COLUMN IF NOT EXISTS telefono_adoptante text
    `);

    await this.datosAdopcion(
      queryRunner,
      `adoptado
       OR (
         nombre_adoptante IS NULL
         AND direccion_adoptante IS NULL
         AND telefono_adoptante IS NULL
         AND fecha_adopcion IS NULL
         AND foto_entrega_ruta IS NULL
       )`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await this.datosAdopcion(
      queryRunner,
      `adoptado
       OR (
         nombre_adoptante IS NULL
         AND direccion_adoptante IS NULL
         AND fecha_adopcion IS NULL
         AND foto_entrega_ruta IS NULL
       )`,
    );

    await queryRunner.query(`
      ALTER TABLE public.animales
        DROP COLUMN IF EXISTS telefono_adoptante
    `);
  }

  /** Cambia la restricción en una sola sentencia: nunca queda sin ella. */
  private async datosAdopcion(
    queryRunner: QueryRunner,
    condicion: string,
  ): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.animales
        DROP CONSTRAINT IF EXISTS ck_animales_datos_adopcion,
        ADD CONSTRAINT ck_animales_datos_adopcion CHECK (${condicion})
    `);
  }
}
