import { FotoMarco, FotosConVisor } from '@/components/admin/ui/FotoMarco';
import { etiquetaDeAmpliacion } from '@/components/admin/ui/etiquetaAmpliacion';
import { cn } from '@/lib/cn';

export type FotoDetalle = {
  src: string | null;
  etiqueta: string;
  /** La foto conserva su orientación. Animales sigue recortando. */
  encajar?: boolean;
  imagenClassName?: string;
};

export type FilaDetalle = {
  id: string;
  icono: React.ReactNode;
  etiqueta: string;
  valor: React.ReactNode;
  divisor?: boolean;
  alto?: 'fijo' | 'auto';
  valorClassName?: string;
};

type PanelDetalleProps = {
  fotos: FotoDetalle[];
  titulo: string;
  subtitulo: string;
  accion?: React.ReactNode;
  antes?: React.ReactNode;
  /** Texto largo bajo el título. Las filas siguen siendo pares etiqueta-valor. */
  cuerpo?: React.ReactNode;
  filas: FilaDetalle[];
  className?: string;
};

export function PanelDetalle({
  fotos,
  titulo,
  subtitulo,
  accion,
  antes,
  cuerpo,
  filas,
  className,
}: PanelDetalleProps) {
  return (
    <aside
      className={cn(
        'flex shrink-0 flex-col items-center gap-5 border-linea p-7',
        className ?? 'w-(--spacing-panel-detalle) border-l',
      )}
    >
      {antes}
      {fotos.length > 0 ? (
        <FotosDeDetalle fotos={fotos} />
      ) : null}
      <div className="flex w-full flex-col items-center gap-1 text-center">
        <h2 className="t-detalle w-full text-negro">{titulo}</h2>
        <p className="t-small text-negro">{subtitulo}</p>
      </div>
      {accion}
      {cuerpo ? <div className="w-full text-left">{cuerpo}</div> : null}
      <dl className="w-full">
        {filas.map((fila) => (
          <div
            key={fila.id}
            className={cn(
              'flex items-center justify-between gap-3',
              fila.alto === 'auto' ? 'py-3' : 'h-dato-admin',
              fila.divisor === false ? '' : 'border-b border-linea',
            )}
          >
            <dt className="flex items-center gap-2.5 text-negro">
              <span className="text-negro" aria-hidden="true">
                {fila.icono}
              </span>
              <span className="t-control">{fila.etiqueta}</span>
            </dt>
            <dd className={cn('text-right text-negro', fila.valorClassName ?? 't-nav')}>{fila.valor}</dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}

function FotosDeDetalle({ fotos }: { fotos: FotoDetalle[] }) {
  const ampliables = fotos.flatMap((foto) =>
    foto.src ? [{ src: foto.src, alt: foto.etiqueta }] : [],
  );

  return (
    <FotosConVisor fotos={ampliables}>
      {(abrir) => (
        <div className="flex w-full gap-2">
          {fotos.map((foto) => {
            const indice = ampliables.findIndex(
              (item) => item.src === foto.src && item.alt === foto.etiqueta,
            );
            return (
              <FotoMarco
                key={foto.etiqueta}
                src={foto.src}
                etiqueta={foto.etiqueta}
                encajar={foto.encajar}
                imagenClassName={foto.imagenClassName}
                onAmpliar={indice >= 0 ? () => abrir(indice) : undefined}
                etiquetaAmpliar={
                  indice >= 0 ? etiquetaDeAmpliacion(indice, ampliables.length) : undefined
                }
              />
            );
          })}
        </div>
      )}
    </FotosConVisor>
  );
}
