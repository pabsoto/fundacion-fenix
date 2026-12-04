import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, ChevronUp, Mail } from 'lucide-react'
import { BotonPildora } from '@/components/admin/ui/BotonPildora'
import { Card } from '@/components/ui/Card'
import {
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
  WhatsAppIcon,
} from '@/components/ui/icons'
import { textosAdmin } from '@/content/textos-admin'
import { useVistaAntesDeEscritorio, useVistaMovil } from '@/hooks/useVistaMovil'
import { cn } from '@/lib/cn'
import { textoVisibleCanal, validarCanal, type ErroresCanal } from '@/schemas/canal-admin'
import {
  actualizarCanal,
  listarCanales,
  type CanalAdmin,
  type TipoCanalAdmin,
} from '@/services/admin/canales.service'

/** Misma salida que el aviso de Donaciones: visible, luego se desvanece. */
const AVISO_VISIBLE_MS = 5000
const AVISO_ENTRADA_MS = 280
const AVISO_SALIDA_MS = 240

type FilaCanal = {
  url: string
  textoEs: string
}

type TarjetaCanalesProps = {
  onCambioSucio: (sucio: boolean) => void
}

const ICONOS: Record<TipoCanalAdmin, typeof FacebookIcon | typeof Mail> = {
  whatsapp: WhatsAppIcon,
  facebook: FacebookIcon,
  instagram: InstagramIcon,
  tiktok: TikTokIcon,
  email: Mail,
}

function desde(canal: CanalAdmin): FilaCanal {
  return { url: canal.url, textoEs: canal.textoEs ?? '' }
}

function distinto(fila: FilaCanal, canal: CanalAdmin): boolean {
  return (
    fila.url.trim() !== canal.url.trim() ||
    textoVisibleCanal(fila.textoEs) !== textoVisibleCanal(canal.textoEs ?? '')
  )
}

function canalMuestraTexto(tipo: string): boolean {
  return tipo === 'whatsapp'
}

function nombreCanal(tipo: string): string {
  if (tipo in textosAdmin.contenido.nombresCanal) {
    return textosAdmin.contenido.nombresCanal[tipo as TipoCanalAdmin]
  }
  return tipo
}

export function TarjetaCanales({ onCambioSucio }: TarjetaCanalesProps) {
  const movil = useVistaMovil()
  const apilar = useVistaAntesDeEscritorio()
  const textos = textosAdmin.contenido
  const queryClient = useQueryClient()
  const canalesQuery = useQuery({
    queryKey: ['admin-canales'],
    queryFn: listarCanales,
  })
  const [firmaAplicada, setFirmaAplicada] = useState<string | null>(null)
  const [filas, setFilas] = useState<Record<string, FilaCanal>>({})
  const [errores, setErrores] = useState<Record<string, ErroresCanal>>({})
  const [guardando, setGuardando] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [toastSaliendo, setToastSaliendo] = useState(false)
  const [marcaToast, setMarcaToast] = useState(0)
  const [abierto, setAbierto] = useState<string>('whatsapp')

  const canales = [...(canalesQuery.data ?? [])].sort((a, b) => a.orden - b.orden || a.tipo.localeCompare(b.tipo))
  const firma = canales
    .map((canal) => `${canal.tipo}:${canal.actualizadoEn}:${canal.url}:${canal.textoEs ?? ''}`)
    .join('|')
  const sucio = canales.some((canal) => {
    const fila = filas[canal.tipo]
    return fila ? distinto(fila, canal) : false
  })

  if (canalesQuery.data && firma !== firmaAplicada && !sucio) {
    setFirmaAplicada(firma)
    setFilas(Object.fromEntries(canales.map((canal) => [canal.tipo, desde(canal)])))
    setErrores({})
  }

  useEffect(() => {
    onCambioSucio(sucio)
  }, [onCambioSucio, sucio])

  useEffect(() => {
    if (!toast || toastSaliendo) return
    const timer = window.setTimeout(() => setToastSaliendo(true), AVISO_VISIBLE_MS)
    return () => window.clearTimeout(timer)
  }, [toast, marcaToast, toastSaliendo])

  useEffect(() => {
    if (!toastSaliendo) return
    const timer = window.setTimeout(() => {
      setToast(null)
      setToastSaliendo(false)
    }, AVISO_SALIDA_MS)
    return () => window.clearTimeout(timer)
  }, [toastSaliendo])

  function integrar(guardado: CanalAdmin) {
    queryClient.setQueryData<CanalAdmin[]>(['admin-canales'], (lista) =>
      lista?.map((item) => (item.tipo === guardado.tipo ? guardado : item)),
    )
    setFilas((actual) => ({ ...actual, [guardado.tipo]: desde(guardado) }))
  }

  async function guardar() {
    if (guardando || !sucio) return
    const cambiados = canales.filter((canal) => {
      const fila = filas[canal.tipo]
      return fila ? distinto(fila, canal) : false
    })
    const locales: Record<string, ErroresCanal> = {}
    for (const canal of cambiados) {
      const fila = filas[canal.tipo]
      if (!fila) continue
      const error = validarCanal(fila)
      if (error) locales[canal.tipo] = error
    }
    if (Object.keys(locales).length > 0) {
      setErrores(locales)
      const primero = cambiados.find((canal) => locales[canal.tipo])
      if (primero) setAbierto(primero.tipo)
      return
    }

    setGuardando(true)
    setErrores({})
    const fallos: Record<string, ErroresCanal> = {}
    try {
      for (const canal of cambiados) {
        const fila = filas[canal.tipo]
        if (!fila) continue
        try {
          const guardado = await actualizarCanal(canal, {
            url: fila.url.trim(),
            textoEs: textoVisibleCanal(fila.textoEs),
          })
          integrar(guardado)
        } catch (error) {
          fallos[canal.tipo] = {
            url: error instanceof Error ? error.message : textosAdmin.supuestos.noGuardado,
          }
        }
      }
      setErrores(fallos)
      const fallo = Object.keys(fallos)[0]
      if (fallo) setAbierto(fallo)
      if (Object.keys(fallos).length === 0) {
        setToast(textosAdmin.supuestos.guardado)
        setToastSaliendo(false)
        setMarcaToast((marca) => marca + 1)
        await queryClient.invalidateQueries({ queryKey: ['public-contacts'] })
      }
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Card
      radius="admin"
      elevated="panel"
      className={cn('flex w-full min-w-0 flex-col', apilar ? 'gap-3 px-4 py-5' : 'gap-4 p-7')}
    >
      <header className="flex flex-col gap-1">
        <h2 className="t-heading-md text-negro">{textos.canalesTitulo}</h2>
        <p className="t-small text-texto-secundario">{apilar ? textos.canalesNotaMovil : textos.canalesNota}</p>
      </header>

      {canalesQuery.isPending ? (
        <div className="flex flex-col gap-3" role="status" aria-label={textosAdmin.supuestos.cargando}>
          <div className="bg-crema-tono h-11 animate-pulse rounded-btn" />
          <div className="bg-crema-tono h-11 animate-pulse rounded-btn" />
          <div className="bg-crema-tono h-11 animate-pulse rounded-btn" />
        </div>
      ) : canalesQuery.isError ? (
        <div className="flex flex-col items-start gap-4">
          <p className="t-body text-negro" role="alert">
            {canalesQuery.error instanceof Error
              ? canalesQuery.error.message
              : textosAdmin.supuestos.error}
          </p>
          <BotonPildora variante="ghost" onClick={() => void canalesQuery.refetch()}>
            {textosAdmin.supuestos.reintentar}
          </BotonPildora>
        </div>
      ) : canales.length === 0 ? (
        <p className="t-body text-negro">{textosAdmin.supuestos.vacio}</p>
      ) : (
        <form
          className={cn('flex flex-col', apilar ? 'gap-3' : 'gap-4')}
          onSubmit={(event) => {
            event.preventDefault()
            void guardar()
          }}
        >
          {apilar ? null : (
            <div className="flex gap-4">
              <span className="w-(--spacing-canal-nombre) shrink-0" />
              <span className="t-small text-texto-secundario min-w-0 flex-1">{textos.enlace}</span>
            </div>
          )}

          {canales.map((canal, indice) => {
            const fila = filas[canal.tipo] ?? desde(canal)
            const error = errores[canal.tipo]
            const Icono = ICONOS[canal.tipo]
            const nombre = nombreCanal(canal.tipo)
            const muestraTexto = canalMuestraTexto(canal.tipo)
            const idUrl = `canal-${canal.tipo}-url`
            const idTexto = `canal-${canal.tipo}-texto`
            const claseCampo =
              'rounded-admin-control border-linea text-negro placeholder:text-placeholder h-(--size-control-admin) min-w-0 border bg-blanco px-4'
            if (apilar) {
              const desplegado = abierto === canal.tipo
              return (
                <div
                  key={canal.tipo}
                  className={cn('flex flex-col', indice > 0 && 'border-linea border-t pt-3')}
                >
                  <button
                    type="button"
                    aria-expanded={desplegado}
                    className="flex h-12 w-full items-center justify-between gap-3 text-left"
                    onClick={() => setAbierto(desplegado ? '' : canal.tipo)}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="bg-crema-tono flex size-10 shrink-0 items-center justify-center rounded-full text-negro">
                        {Icono ? <Icono className="size-4.5" /> : null}
                      </span>
                      <span className="t-nav font-semibold text-negro">{nombre}</span>
                    </span>
                    {desplegado ? (
                      <ChevronUp className="size-5 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="size-5 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                  {desplegado ? (
                    <div className="flex flex-col gap-3 pt-1">
                      <label htmlFor={idUrl} className="t-chip text-negro flex flex-col gap-2">
                        {textos.enlace}
                        <input
                          id={idUrl}
                          aria-label={`${nombre} ${textos.enlace}`}
                          value={fila.url}
                          maxLength={500}
                          aria-invalid={error?.url ? true : undefined}
                          aria-describedby={error?.url ? `${idUrl}-error` : undefined}
                          onChange={(event) => {
                            setFilas((actual) => ({
                              ...actual,
                              [canal.tipo]: { ...fila, url: event.target.value },
                            }))
                            setErrores((actual) => ({
                              ...actual,
                              [canal.tipo]: { ...actual[canal.tipo], url: undefined },
                            }))
                            setToast(null)
                          }}
                          className={cn(claseCampo, 't-control w-full text-base!')}
                        />
                      </label>
                      {muestraTexto ? (
                      <label htmlFor={idTexto} className="t-chip text-negro flex flex-col gap-2">
                        {textos.textoVisible}
                        <input
                          id={idTexto}
                          aria-label={`${nombre} ${textos.textoVisible}`}
                          value={fila.textoEs}
                          maxLength={200}
                          lang="es"
                          aria-invalid={error?.textoEs ? true : undefined}
                          aria-describedby={error?.textoEs ? `${idTexto}-error` : undefined}
                          onChange={(event) => {
                            setFilas((actual) => ({
                              ...actual,
                              [canal.tipo]: { ...fila, textoEs: event.target.value },
                            }))
                            setErrores((actual) => ({
                              ...actual,
                              [canal.tipo]: { ...actual[canal.tipo], textoEs: undefined },
                            }))
                            setToast(null)
                          }}
                          className={cn(claseCampo, 't-control w-full text-base!')}
                        />
                      </label>
                      ) : null}
                      {error?.url ? (
                        <p id={`${idUrl}-error`} className="t-small text-naranja" role="alert">
                          {error.url}
                        </p>
                      ) : null}
                      {muestraTexto && error?.textoEs ? (
                        <p id={`${idTexto}-error`} className="t-small text-naranja" role="alert">
                          {error.textoEs}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              )
            }
            return (
              <div key={canal.tipo} className="flex flex-col gap-1">
                <div className="flex items-center gap-4">
                  <div className="flex w-(--spacing-canal-nombre) shrink-0 items-center gap-2.5">
                    <span className="bg-crema-tono flex size-10 items-center justify-center rounded-full text-negro">
                      {Icono ? <Icono className="size-4.5" /> : null}
                    </span>
                    <span className="t-nav font-semibold text-negro">{nombre}</span>
                  </div>
                  <input
                    id={idUrl}
                    aria-label={`${nombre} ${textos.enlace}`}
                    value={fila.url}
                    maxLength={500}
                    aria-invalid={error?.url ? true : undefined}
                    aria-describedby={error?.url ? `${idUrl}-error` : undefined}
                    onChange={(event) => {
                      setFilas((actual) => ({
                        ...actual,
                        [canal.tipo]: { ...fila, url: event.target.value },
                      }))
                      setErrores((actual) => ({ ...actual, [canal.tipo]: { ...actual[canal.tipo], url: undefined } }))
                      setToast(null)
                    }}
                    className="rounded-admin-control border-linea t-control text-negro placeholder:text-placeholder h-(--size-control-admin) min-w-0 flex-1 border bg-blanco px-4"
                  />
                </div>
                {muestraTexto ? (
                  <label
                    htmlFor={idTexto}
                    className="t-chip text-negro flex flex-col gap-2 pl-[calc(var(--spacing-canal-nombre)+1rem)]"
                  >
                    {textos.textoVisible}
                    <input
                      id={idTexto}
                      aria-label={`${nombre} ${textos.textoVisible}`}
                      value={fila.textoEs}
                      maxLength={200}
                      lang="es"
                      aria-invalid={error?.textoEs ? true : undefined}
                      aria-describedby={error?.textoEs ? `${idTexto}-error` : undefined}
                      onChange={(event) => {
                        setFilas((actual) => ({
                          ...actual,
                          [canal.tipo]: { ...fila, textoEs: event.target.value },
                        }))
                        setErrores((actual) => ({
                          ...actual,
                          [canal.tipo]: { ...actual[canal.tipo], textoEs: undefined },
                        }))
                        setToast(null)
                      }}
                      className="rounded-admin-control border-linea t-control text-negro placeholder:text-placeholder h-(--size-control-admin) w-full border bg-blanco px-4"
                    />
                  </label>
                ) : null}
                {error?.url ? (
                  <p id={`${idUrl}-error`} className={cn('t-small text-naranja pl-[calc(var(--spacing-canal-nombre)+1rem)]')} role="alert">
                    {error.url}
                  </p>
                ) : null}
                {muestraTexto && error?.textoEs ? (
                  <p id={`${idTexto}-error`} className="t-small text-naranja" role="alert">
                    {error.textoEs}
                  </p>
                ) : null}
              </div>
            )
          })}

          <div className={apilar ? 'flex' : 'flex justify-end'}>
            <BotonPildora
              type="submit"
              className={apilar ? 'h-(--size-control-admin) w-full' : undefined}
              disabled={!sucio || guardando}
              aria-busy={guardando}
            >
              {guardando ? textosAdmin.supuestos.guardando : textos.guardarCanales}
            </BotonPildora>
          </div>
        </form>
      )}

      {toast ? (
        <p
          key={marcaToast}
          role="status"
          className={cn(
            'aviso-exito t-nav bg-negro text-crema fixed left-1/2 z-30 rounded-pill px-5 py-3',
            movil
              ? 'bottom-[calc(var(--spacing-contenido-bajo-barra)+env(safe-area-inset-bottom,0px))]'
              : 'bottom-6',
            toastSaliendo ? 'aviso-exito-salir' : 'aviso-exito-entrar',
          )}
          style={{ animationDuration: `${toastSaliendo ? AVISO_SALIDA_MS : AVISO_ENTRADA_MS}ms` }}
        >
          {toast}
        </p>
      ) : null}
    </Card>
  )
}
