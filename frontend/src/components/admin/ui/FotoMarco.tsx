import { useState } from 'react'
import { VisorFotos } from '@/components/ui/GaleriaFotos'
import { etiquetaDeAmpliacion } from '@/components/admin/ui/etiquetaAmpliacion'
import { textosAdmin } from '@/content/textos-admin'
import { cn } from '@/lib/cn'

export type FotoAmpliable = {
  src: string
  alt: string
}

type FotoMarcoProps = {
  src: string | null
  etiqueta: string
  /** Conserva la orientación de la foto. Sin esto, se recorta. */
  encajar?: boolean
  imagenClassName?: string
  className?: string
  onAmpliar?: () => void
  etiquetaAmpliar?: string
}

export function FotoMarco({
  src,
  etiqueta,
  encajar,
  imagenClassName,
  className,
  onAmpliar,
  etiquetaAmpliar,
}: FotoMarcoProps) {
  const [rota, setRota] = useState(false)
  const visible = Boolean(src) && !rota
  const clase = cn(
    'relative h-foto-detalle min-w-0 flex-1 overflow-hidden rounded-btn bg-crema-tono',
    className,
  )
  const contenido = (
    <>
      {visible ? (
        <img
          src={src ?? undefined}
          alt=""
          className={cn(
            'absolute inset-0 size-full',
            encajar ? 'object-contain' : 'object-cover',
            imagenClassName,
          )}
          onError={() => setRota(true)}
        />
      ) : null}
      <span className="t-foto text-negro pointer-events-none absolute bottom-2 left-2 rounded-pill bg-blanco px-2.5 py-1">
        {etiqueta}
      </span>
    </>
  )

  if (!visible || !onAmpliar) {
    return <div className={clase}>{contenido}</div>
  }

  return (
    <button
      type="button"
      className={cn(
        clase,
        'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-negro',
      )}
      aria-label={etiquetaAmpliar}
      onClick={onAmpliar}
    >
      {contenido}
    </button>
  )
}

export function FotosConVisor({
  fotos,
  onQuitar,
  children,
}: {
  fotos: FotoAmpliable[]
  /** Quita la foto que se está viendo y deja el visor en la siguiente. */
  onQuitar?: (indice: number) => void
  children: (abrir: (indice: number) => void) => React.ReactNode
}) {
  const [indice, setIndice] = useState<number | null>(null)
  const [quitarDesdeVisor, setQuitarDesdeVisor] = useState(false)
  const clave = fotos.map((foto) => foto.src).join('|')
  const [claveAnterior, setClaveAnterior] = useState(clave)

  // Si cambian las fotos desde fuera, se cierra el visor. Si se quitó una
  // desde el visor, se queda en la que ocupó su lugar.
  if (clave !== claveAnterior) {
    setClaveAnterior(clave)
    if (quitarDesdeVisor) setQuitarDesdeVisor(false)
    if (!quitarDesdeVisor || fotos.length === 0) setIndice(null)
    else setIndice((actual) => (actual === null ? null : Math.min(actual, fotos.length - 1)))
  }

  function quitar(posicion: number) {
    setQuitarDesdeVisor(true)
    onQuitar?.(posicion)
  }

  return (
    <>
      {children(setIndice)}
      {indice !== null && fotos.length > 0 ? (
        <VisorFotos
          fotos={fotos.map((foto) => foto.src)}
          indiceInicial={Math.min(indice, fotos.length - 1)}
          textoAlt={(numero) => fotos[numero - 1]?.alt ?? ''}
          onClose={() => setIndice(null)}
          onQuitar={onQuitar ? quitar : undefined}
          etiquetaQuitar={onQuitar ? textosAdmin.nuevaCampana.quitarFoto : undefined}
        />
      ) : null}
    </>
  )
}

/** Una sola foto, con el marco que ya tenga la pantalla. El clic abre el visor. */
export function PreviaAmpliable({
  src,
  alt,
  className,
  imagenClassName = 'size-full object-cover',
}: {
  src: string
  alt: string
  className?: string
  imagenClassName?: string
}) {
  return (
    <FotosConVisor fotos={[{ src, alt }]}>
      {(abrir) => (
        <button
          type="button"
          className={cn(
            'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-negro',
            className,
          )}
          aria-label={etiquetaDeAmpliacion(0, 1)}
          onClick={() => abrir(0)}
        >
          <img src={src} alt={alt} className={imagenClassName} />
        </button>
      )}
    </FotosConVisor>
  )
}
