import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { BotonPildora } from '@/components/admin/ui/BotonPildora'
import { CampoTexto } from '@/components/admin/ui/CampoTexto'
import { Card } from '@/components/ui/Card'
import { Interruptor } from '@/components/admin/ui/Interruptor'
import { MarcaEstado } from '@/components/admin/ui/MarcaEstado'
import { ModalAdmin } from '@/components/admin/ui/ModalAdmin'
import { PreviaAmpliable } from '@/components/admin/ui/FotoMarco'
import { ReemplazarImagen } from '@/components/admin/ui/ReemplazarImagen'
import { textosAdmin } from '@/content/textos-admin'
import { useVistaAntesDeEscritorio, useVistaMovil } from '@/hooks/useVistaMovil'
import { cn } from '@/lib/cn'
import {
  bloqueMuestraImagen,
  bloqueUsaTitulo,
  nombreBloque,
  validarBloque,
  type BorradorBloque,
  type ErroresBloque,
} from '@/schemas/contenido-bloque'
import { agruparBloques, type IdGrupoContenido } from '@/schemas/grupos-contenido'
import {
  actualizarContenido,
  listarContenido,
  reemplazarImagenContenido,
  traducirTexto,
  type ActualizarContenido,
  type ContenidoInstitucionalAdmin,
} from '@/services/admin/contenido.service'

/** Misma salida que el aviso de Donaciones: visible, luego se desvanece. */
const AVISO_VISIBLE_MS = 5000
const AVISO_ENTRADA_MS = 280
const AVISO_SALIDA_MS = 240

type EditorSeccionesProps = {
  salidaPendiente: boolean
  onCambioSucio: (sucio: boolean) => void
  onCancelarSalida: () => void
  onConfirmarSalida: () => void
}

function desde(bloque: ContenidoInstitucionalAdmin): BorradorBloque {
  return {
    tituloEs: bloque.tituloEs ?? '',
    tituloEn: bloque.tituloEn ?? '',
    textoEs: bloque.textoEs ?? '',
    textoEn: bloque.textoEn ?? '',
    visible: bloque.visible,
  }
}

function aPayload(borrador: BorradorBloque, clave: string): ActualizarContenido {
  const usaTitulo = bloqueUsaTitulo(clave)
  return {
    tituloEs: usaTitulo ? borrador.tituloEs.trim() : null,
    tituloEn: usaTitulo ? borrador.tituloEn.trim() : null,
    textoEs: borrador.textoEs.trim(),
    textoEn: borrador.textoEn.trim(),
    visible: borrador.visible,
  }
}

function textoDistinto(borrador: BorradorBloque, bloque: ContenidoInstitucionalAdmin): boolean {
  const payload = aPayload(borrador, bloque.clave)
  const usaTitulo = bloqueUsaTitulo(bloque.clave)
  return (
    payload.tituloEs !== (usaTitulo ? (bloque.tituloEs ?? '').trim() : null) ||
    payload.tituloEn !== (usaTitulo ? (bloque.tituloEn ?? '').trim() : null) ||
    payload.textoEs !== (bloque.textoEs ?? '').trim() ||
    payload.textoEn !== (bloque.textoEn ?? '').trim() ||
    payload.visible !== bloque.visible
  )
}

function fechaCorta(iso: string): string {
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return iso
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/La_Paz',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(fecha)
  const [anio, mes, dia] = partes.split('-').map(Number)
  const nombre = mes ? textosAdmin.donaciones.meses[mes - 1] : undefined
  if (!anio || !dia || !nombre) return iso
  return textosAdmin.donaciones.fechaCorta(dia, nombre, anio)
}

function ChipIdioma({
  activo,
  children,
  onClick,
  compacto = false,
}: {
  activo: boolean
  children: React.ReactNode
  onClick: () => void
  compacto?: boolean
}) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      className={cn(
        't-chip inline-flex items-center justify-center rounded-pill',
        compacto
          ? 'min-h-10 px-4'
          : 'min-h-(--size-toque-admin) flex-1 px-3.5',
        activo ? 'bg-negro text-crema' : 'border border-linea text-negro',
      )}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

export function EditorSecciones({
  salidaPendiente,
  onCambioSucio,
  onCancelarSalida,
  onConfirmarSalida,
}: EditorSeccionesProps) {
  const movil = useVistaMovil()
  const apilar = useVistaAntesDeEscritorio()
  const textos = textosAdmin.contenido
  const queryClient = useQueryClient()
  const selectorRef = useRef<HTMLDivElement>(null)
  const bloquesQuery = useQuery({
    queryKey: ['admin-contenido'],
    queryFn: listarContenido,
  })
  const [claveSel, setClaveSel] = useState<string | null>(null)
  const [ajustado, setAjustado] = useState<string | null>(null)
  const [draft, setDraft] = useState<BorradorBloque | null>(null)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [errores, setErrores] = useState<ErroresBloque>({})
  const [avisoImagen, setAvisoImagen] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [toastSaliendo, setToastSaliendo] = useState(false)
  const [marcaToast, setMarcaToast] = useState(0)
  const [pendiente, setPendiente] = useState<string | null>(null)
  const [idioma, setIdioma] = useState<'es' | 'en'>('es')
  const [idiomaCampos, setIdiomaCampos] = useState<'es' | 'en'>('es')
  const [selectorAbierto, setSelectorAbierto] = useState(false)
  const [vista, setVista] = useState<{ archivo: File | null; url: string | null }>({
    archivo: null,
    url: null,
  })

  const bloques = bloquesQuery.data ?? []
  const grupos = agruparBloques(bloques)
  const clave =
    claveSel && bloques.some((bloque) => bloque.clave === claveSel)
      ? claveSel
      : (grupos[0]?.bloques[0]?.clave ?? null)
  const bloque = bloques.find((item) => item.clave === clave) ?? null
  const grupo = grupos.find((item) => item.bloques.some((parte) => parte.clave === bloque?.clave))

  if (bloque && ajustado !== bloque.clave) {
    setAjustado(bloque.clave)
    setDraft(desde(bloque))
    setArchivo(null)
    setErrores({})
    setAvisoImagen(false)
    setErrorGuardado(null)
  }

  if (archivo !== vista.archivo) {
    setVista({
      archivo,
      url: archivo ? URL.createObjectURL(archivo) : null,
    })
  }

  const sucio = Boolean(
    draft && bloque && (textoDistinto(draft, bloque) || archivo),
  )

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

  function anunciarGuardado() {
    setToast(textosAdmin.supuestos.guardado)
    setToastSaliendo(false)
    setMarcaToast((marca) => marca + 1)
  }

  useEffect(() => {
    if (!selectorAbierto) return
    function fuera(event: MouseEvent) {
      if (!selectorRef.current?.contains(event.target as Node)) setSelectorAbierto(false)
    }
    function tecla(event: KeyboardEvent) {
      if (event.key === 'Escape') setSelectorAbierto(false)
    }
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [selectorAbierto])

  useEffect(() => {
    const url = vista.url
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [vista.url])

  function integrar(actual: ContenidoInstitucionalAdmin) {
    queryClient.setQueryData<ContenidoInstitucionalAdmin[]>(['admin-contenido'], (lista) =>
      lista?.map((item) => (item.clave === actual.clave ? actual : item)),
    )
    setDraft(desde(actual))
  }

  function elegir(siguiente: string) {
    if (siguiente === clave) return
    if (sucio) {
      setPendiente(siguiente)
      return
    }
    setClaveSel(siguiente)
  }

  function elegirGrupo(id: IdGrupoContenido) {
    const destino = grupos.find((item) => item.id === id)?.bloques[0]
    if (!destino) return
    elegir(destino.clave)
  }

  function cambiarEspanol(campo: 'tituloEs' | 'textoEs', valor: string) {
    setDraft((actual) => (actual ? { ...actual, [campo]: valor } : actual))
    setErrores((actual) => ({ ...actual, [campo]: undefined }))
    setErrorGuardado(null)
  }

  function cambiarIngles(campo: 'tituloEn' | 'textoEn', valor: string) {
    setDraft((actual) => (actual ? { ...actual, [campo]: valor } : actual))
    setErrores((actual) => ({ ...actual, [campo]: undefined }))
  }

  async function traducirAlGuardar(
    borrador: BorradorBloque,
    origen: ContenidoInstitucionalAdmin,
  ): Promise<BorradorBloque> {
    let siguiente = borrador
    const pares = [
      ['tituloEs', 'tituloEn'],
      ['textoEs', 'textoEn'],
    ] as const
    for (const [campo, destino] of pares) {
      if (campo === 'tituloEs' && !bloqueUsaTitulo(origen.clave)) continue
      const espanol = borrador[campo].trim()
      const ingles = borrador[destino].trim()
      const originalEs = (origen[campo] ?? '').trim()
      const originalEn = (origen[destino] ?? '').trim()
      if (!espanol || espanol === originalEs || ingles !== originalEn) continue
      const traducido = await traducirTexto(espanol)
      if (traducido === null) continue
      siguiente = { ...siguiente, [destino]: traducido }
    }
    return siguiente
  }

  function descartar() {
    if (!bloque) return
    setDraft(desde(bloque))
    setArchivo(null)
    setErrores({})
    setAvisoImagen(false)
    setErrorGuardado(null)
  }

  async function guardar() {
    if (guardando || !bloque || !draft || !sucio) return
    const validacion = validarBloque(draft, bloque.clave)
    if (validacion) {
      setErrores(validacion)
      if (apilar) {
        const espanol = Boolean(validacion.tituloEs || validacion.textoEs)
        const ingles = Boolean(validacion.tituloEn || validacion.textoEn)
        if (ingles && !espanol) setIdiomaCampos('en')
        if (espanol && !ingles) setIdiomaCampos('es')
      }
      return
    }
    setErrores({})
    setGuardando(true)
    setErrorGuardado(null)
    setAvisoImagen(false)
    try {
      const listo = await traducirAlGuardar(draft, bloque)
      const despues = validarBloque(listo, bloque.clave)
      if (despues) {
        setDraft(listo)
        setErrores(despues)
        return
      }
      setDraft(listo)
      let actual = bloque
      if (textoDistinto(listo, bloque)) {
        actual = await actualizarContenido(bloque.clave, aPayload(listo, bloque.clave))
        integrar(actual)
      }
      if (archivo) {
        try {
          actual = await reemplazarImagenContenido(bloque.clave, archivo)
          integrar(actual)
          setArchivo(null)
          anunciarGuardado()
        } catch {
          setAvisoImagen(true)
        }
      } else {
        anunciarGuardado()
      }
    } catch (error) {
      setErrorGuardado(
        error instanceof Error ? error.message : textosAdmin.supuestos.noGuardado,
      )
    } finally {
      setGuardando(false)
    }
  }

  function confirmarSalida() {
    if (pendiente) {
      setClaveSel(pendiente)
      setPendiente(null)
      return
    }
    onConfirmarSalida()
  }

  const modalAbierto = pendiente !== null || salidaPendiente
  const tituloVista = idioma === 'en' ? draft?.tituloEn : draft?.tituloEs
  const textoVista = idioma === 'en' ? draft?.textoEn : draft?.textoEs
  const muestraImagen = bloque ? bloqueMuestraImagen(bloque) : false
  const srcVista = vista.url ?? bloque?.imagenUrl ?? null

  const camposEs = idiomaCampos === 'es'

  return (
    <>
    {apilar && bloque && draft && grupo ? (
      <div className="flex w-full min-w-0 flex-col gap-4">
        <div ref={selectorRef} className="relative">
          <button
            type="button"
            aria-expanded={selectorAbierto}
            aria-controls="selector-bloques"
            className="border-linea flex w-full items-center gap-3 rounded-card border bg-blanco py-3 pr-3 pl-4 text-left"
            onClick={() => setSelectorAbierto((abierto) => !abierto)}
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="t-eyebrow text-texto-secundario">{textos.bloque}</span>
              <span className="t-nav text-negro truncate font-semibold">{textos.grupos[grupo.id]}</span>
            </span>
            <span className="shrink-0">
              <MarcaEstado activo={grupo.bloques.some((parte) => parte.visible)}>
                {grupo.bloques.every((parte) => parte.visible)
                  ? textos.visible
                  : grupo.bloques.some((parte) => parte.visible)
                    ? textos.parcial
                    : textos.oculto}
              </MarcaEstado>
            </span>
            <ChevronDown
              className={cn('size-5 shrink-0 text-negro', selectorAbierto && 'rotate-180')}
              aria-hidden="true"
            />
          </button>
          {selectorAbierto ? (
            <div
              id="selector-bloques"
              role="listbox"
              aria-label={textos.bloque}
              className="border-linea absolute z-20 mt-2 flex w-full flex-col gap-1 rounded-card border bg-blanco p-2 shadow-desplegable-admin"
            >
              {grupos.map((item) => {
                const seleccionado = item.id === grupo.id
                const visibles = item.bloques.filter((parte) => parte.visible).length
                const estado =
                  visibles === item.bloques.length ? 'visible' : visibles === 0 ? 'oculto' : 'parcial'
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={seleccionado}
                    className={
                      seleccionado
                        ? 'bg-crema-tono flex min-h-12 w-full items-center justify-between gap-2 rounded-btn px-3.5 py-2 text-left'
                        : 'flex min-h-12 w-full items-center justify-between gap-2 rounded-btn px-3.5 py-2 text-left'
                    }
                    onClick={() => {
                      setSelectorAbierto(false)
                      elegirGrupo(item.id)
                    }}
                  >
                    <span className={seleccionado ? 't-nav min-w-0 font-semibold' : 't-nav min-w-0'}>
                      {textos.grupos[item.id]}
                    </span>
                    <MarcaEstado activo={estado !== 'oculto'}>
                      {estado === 'visible'
                        ? textos.visible
                        : estado === 'oculto'
                          ? textos.oculto
                          : textos.parcial}
                    </MarcaEstado>
                  </button>
                )
              })}
            </div>
          ) : null}
        </div>

        <Card radius="admin" elevated="panel" className="flex flex-col gap-4 px-4 py-5">
          <form
            className="flex flex-col gap-4 [&_textarea]:h-(--spacing-area-contenido-movil)"
            onSubmit={(event) => {
              event.preventDefault()
              void guardar()
            }}
          >
            <h2 className="t-heading-card text-negro">{textos.grupos[grupo.id]}</h2>
            {grupo.bloques.length > 1 ? (
              <div className="flex flex-col gap-1" aria-label={textos.textosDeSeccion}>
                <p className="t-eyebrow text-texto-secundario">{textos.textosDeSeccion}</p>
                {grupo.bloques.map((item) => {
                  const activo = item.clave === bloque.clave
                  return (
                    <button
                      key={item.clave}
                      type="button"
                      aria-pressed={activo}
                      className={
                        activo
                          ? 'bg-crema-tono flex min-h-12 w-full items-center justify-between gap-2 rounded-btn px-3.5 text-left'
                          : 'flex min-h-12 w-full items-center justify-between gap-2 rounded-btn px-3.5 text-left'
                      }
                      onClick={() => elegir(item.clave)}
                    >
                      <span className={activo ? 't-nav min-w-0 truncate font-semibold' : 't-nav min-w-0 truncate'}>
                        {nombreBloque(item)}
                      </span>
                      <MarcaEstado activo={item.visible}>
                        {item.visible ? textos.visible : textos.oculto}
                      </MarcaEstado>
                    </button>
                  )
                })}
              </div>
            ) : null}
            <Interruptor
              id={`visible-${bloque.clave}`}
              etiqueta={textos.mostrar}
              nota={textos.mostrarNota}
              activo={draft.visible}
              onChange={(visible) => {
                setDraft({ ...draft, visible })
                setErrorGuardado(null)
              }}
            />
            <div className="flex gap-2" role="group" aria-label={textos.espanol}>
              <ChipIdioma activo={camposEs} onClick={() => setIdiomaCampos('es')}>
                {textos.espanol}
              </ChipIdioma>
              <ChipIdioma activo={!camposEs} onClick={() => setIdiomaCampos('en')}>
                {textos.ingles}
              </ChipIdioma>
            </div>
            {camposEs ? (
              <>
                {bloqueUsaTitulo(bloque.clave) ? (
                <CampoTexto
                  id={`titulo-es-${bloque.clave}`}
                  etiqueta={textos.campoTitulo}
                  valor={draft.tituloEs}
                  error={errores.tituloEs}
                  idioma="es"
                  toque
                  onChange={(tituloEs) => cambiarEspanol('tituloEs', tituloEs)}
                />
                ) : null}
                <CampoTexto
                  id={`texto-es-${bloque.clave}`}
                  etiqueta={textos.campoTexto}
                  valor={draft.textoEs}
                  error={errores.textoEs}
                  idioma="es"
                  multilinea
                  toque
                  onChange={(textoEs) => cambiarEspanol('textoEs', textoEs)}
                />
              </>
            ) : (
              <>
                {bloqueUsaTitulo(bloque.clave) ? (
                <CampoTexto
                  id={`titulo-en-${bloque.clave}`}
                  etiqueta={textos.campoTituloEn}
                  valor={draft.tituloEn}
                  error={errores.tituloEn}
                  idioma="en"
                  toque
                  onChange={(tituloEn) => cambiarIngles('tituloEn', tituloEn)}
                />
                ) : null}
                <CampoTexto
                  id={`texto-en-${bloque.clave}`}
                  etiqueta={textos.campoTextoEn}
                  valor={draft.textoEn}
                  error={errores.textoEn}
                  idioma="en"
                  multilinea
                  toque
                  onChange={(textoEn) => cambiarIngles('textoEn', textoEn)}
                />
              </>
            )}
            {muestraImagen ? (
              <div className="flex flex-col gap-2.5">
                <p className="t-chip text-negro">{textos.imagen}</p>
                <ReemplazarImagen
                  compacto
                  src={bloque.imagenUrl}
                  archivo={archivo}
                  onArchivo={(nuevo) => {
                    setArchivo(nuevo)
                    setAvisoImagen(false)
                  }}
                />
              </div>
            ) : null}
            <div className="flex gap-3">
              <BotonPildora
                variante="ghost"
                className="h-(--size-control-admin) min-w-0 flex-1"
                disabled={!sucio || guardando}
                onClick={descartar}
              >
                {textos.descartar}
              </BotonPildora>
              <BotonPildora
                type="submit"
                className="h-(--size-control-admin) min-w-0 flex-1"
                disabled={!sucio || guardando}
                aria-busy={guardando}
              >
                {guardando ? textosAdmin.supuestos.guardando : textos.guardar}
              </BotonPildora>
            </div>
            {errorGuardado ? (
              <p className="t-small text-red-700" role="alert">
                {errorGuardado}
              </p>
            ) : null}
            {avisoImagen ? (
              <div className="flex flex-wrap items-center gap-3">
                <p className="t-small text-red-700" role="alert">
                  {textos.imagenNoSubio}
                </p>
                <BotonPildora variante="ghost" disabled={guardando} onClick={() => void guardar()}>
                  {textosAdmin.supuestos.reintentar}
                </BotonPildora>
              </div>
            ) : null}
          </form>
        </Card>

        <Card radius="admin" elevated="panel" className="flex flex-col gap-4 px-4 py-5">
          <div className="flex items-center justify-between gap-3">
            <p className="t-eyebrow text-texto-secundario">{textos.vista}</p>
            <div className="flex gap-1.5" role="group" aria-label={textos.vista}>
              <ChipIdioma compacto activo={idioma === 'es'} onClick={() => setIdioma('es')}>
                {textos.idiomaEs}
              </ChipIdioma>
              <ChipIdioma compacto activo={idioma === 'en'} onClick={() => setIdioma('en')}>
                {textos.idiomaEn}
              </ChipIdioma>
            </div>
          </div>
          <div className="bg-crema-tono flex flex-col gap-3.5 rounded-admin px-4 py-5">
            {draft.visible ? (
              <>
                {muestraImagen ? (
                  <div className="h-(--size-previa-contenido-movil) overflow-hidden rounded-btn bg-blanco">
                    {srcVista ? (
                      <PreviaAmpliable
                        src={srcVista}
                        alt={textos.altImagen}
                        className="block size-full border-0 bg-transparent p-0"
                      />
                    ) : null}
                  </div>
                ) : null}
                {bloqueUsaTitulo(bloque.clave) && tituloVista ? (
                  <p className="t-heading-card text-negro whitespace-pre-wrap">{tituloVista}</p>
                ) : null}
                <p className="t-body text-negro whitespace-pre-wrap">{textoVista}</p>
              </>
            ) : (
              <p className="t-body text-negro">{textos.mostrarNota}</p>
            )}
          </div>
          {draft.visible ? (
          <p className="t-small text-texto-secundario">
            {idioma === 'en' ? textos.vistaNotaEn : textos.vistaNota}
          </p>
          ) : null}
        </Card>
      </div>
    ) : (
    <Card radius="admin" elevated="panel" className="flex w-full min-w-0 items-stretch overflow-hidden">
      {bloquesQuery.isPending ? (
        <div className="flex w-full flex-col gap-3 p-6" role="status" aria-label={textosAdmin.supuestos.cargando}>
          <div className="bg-crema-tono h-4 w-40 animate-pulse rounded-btn" />
          <div className="bg-crema-tono h-12 animate-pulse rounded-btn" />
          <div className="bg-crema-tono h-12 animate-pulse rounded-btn" />
          <div className="bg-crema-tono h-12 animate-pulse rounded-btn" />
        </div>
      ) : bloquesQuery.isError ? (
        <div className="flex flex-col items-start gap-4 p-6">
          <p className="t-body text-negro" role="alert">
            {bloquesQuery.error instanceof Error
              ? bloquesQuery.error.message
              : textosAdmin.supuestos.error}
          </p>
          <BotonPildora variante="ghost" onClick={() => void bloquesQuery.refetch()}>
            {textosAdmin.supuestos.reintentar}
          </BotonPildora>
        </div>
      ) : bloques.length === 0 || !bloque || !draft || !grupo ? (
        <p className="t-body text-negro p-6">{textosAdmin.supuestos.vacio}</p>
      ) : (
        <>
          <div className="flex w-(--spacing-lista-bloques) shrink-0 flex-col gap-1 p-6">
            <p className="t-eyebrow text-texto-secundario">{textos.bloques}</p>
            <div aria-label={textos.bloques} className="flex flex-col gap-1">
              {grupos.map((item) => {
                const seleccionado = item.id === grupo?.id
                const visibles = item.bloques.filter((parte) => parte.visible).length
                const estado =
                  visibles === item.bloques.length ? 'visible' : visibles === 0 ? 'oculto' : 'parcial'
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={seleccionado ? 'true' : undefined}
                    className={
                      seleccionado
                        ? 'bg-crema-tono flex min-h-12 w-full items-center justify-between gap-2 rounded-btn px-3.5 py-2 text-left'
                        : 'flex min-h-12 w-full items-center justify-between gap-2 rounded-btn px-3.5 py-2 text-left'
                    }
                    onClick={() => elegirGrupo(item.id)}
                  >
                    <span className={seleccionado ? 't-nav min-w-0 font-semibold' : 't-nav min-w-0'}>
                      {textos.grupos[item.id]}
                    </span>
                    <MarcaEstado activo={estado !== 'oculto'}>
                      {estado === 'visible'
                        ? textos.visible
                        : estado === 'oculto'
                          ? textos.oculto
                          : textos.parcial}
                    </MarcaEstado>
                  </button>
                )
              })}
            </div>
          </div>

          <form
            className="border-linea flex min-w-0 flex-1 flex-col gap-5 border-l p-7"
            onSubmit={(event) => {
              event.preventDefault()
              void guardar()
            }}
          >
            <header className="flex flex-col gap-1">
              <h2 className="t-heading-card text-negro">{textos.grupos[grupo.id]}</h2>
              <p className="t-small text-texto-secundario">{nombreBloque(bloque)}</p>
            </header>

            {grupo.bloques.length > 1 ? (
              <div className="flex flex-col gap-1" aria-label={textos.textosDeSeccion}>
                <p className="t-eyebrow text-texto-secundario">{textos.textosDeSeccion}</p>
                {grupo.bloques.map((item) => {
                  const activo = item.clave === bloque.clave
                  return (
                    <button
                      key={item.clave}
                      type="button"
                      aria-pressed={activo}
                      className={
                        activo
                          ? 'bg-crema-tono flex min-h-12 w-full items-center justify-between gap-2 rounded-btn px-3.5 text-left'
                          : 'flex min-h-12 w-full items-center justify-between gap-2 rounded-btn px-3.5 text-left'
                      }
                      onClick={() => elegir(item.clave)}
                    >
                      <span className={activo ? 't-nav min-w-0 truncate font-semibold' : 't-nav min-w-0 truncate'}>
                        {nombreBloque(item)}
                      </span>
                      <MarcaEstado activo={item.visible}>
                        {item.visible ? textos.visible : textos.oculto}
                      </MarcaEstado>
                    </button>
                  )
                })}
              </div>
            ) : null}

            <Interruptor
              id={`visible-${bloque.clave}`}
              etiqueta={textos.mostrar}
              nota={textos.mostrarNota}
              activo={draft.visible}
              onChange={(visible) => {
                setDraft({ ...draft, visible })
                setErrorGuardado(null)
              }}
            />

            <div className="flex items-start gap-5">
              <div className="flex min-w-0 flex-1 flex-col gap-4">
                <p className="t-small font-semibold text-negro">{textos.espanol}</p>
                {bloqueUsaTitulo(bloque.clave) ? (
                <CampoTexto
                  id={`titulo-es-${bloque.clave}`}
                  etiqueta={textos.campoTitulo}
                  valor={draft.tituloEs}
                  error={errores.tituloEs}
                  idioma="es"
                  onChange={(tituloEs) => cambiarEspanol('tituloEs', tituloEs)}
                />
                ) : null}
                <CampoTexto
                  id={`texto-es-${bloque.clave}`}
                  etiqueta={textos.campoTexto}
                  valor={draft.textoEs}
                  error={errores.textoEs}
                  idioma="es"
                  multilinea
                  onChange={(textoEs) => cambiarEspanol('textoEs', textoEs)}
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-4">
                <p className="t-small font-semibold text-negro">{textos.ingles}</p>
                {bloqueUsaTitulo(bloque.clave) ? (
                <CampoTexto
                  id={`titulo-en-${bloque.clave}`}
                  etiqueta={textos.campoTituloEn}
                  valor={draft.tituloEn}
                  error={errores.tituloEn}
                  idioma="en"
                  onChange={(tituloEn) => cambiarIngles('tituloEn', tituloEn)}
                />
                ) : null}
                <CampoTexto
                  id={`texto-en-${bloque.clave}`}
                  etiqueta={textos.campoTextoEn}
                  valor={draft.textoEn}
                  error={errores.textoEn}
                  idioma="en"
                  multilinea
                  onChange={(textoEn) => cambiarIngles('textoEn', textoEn)}
                />
              </div>
            </div>

            {muestraImagen ? (
              <div className="flex flex-col gap-2.5">
                <p className="t-chip text-negro">{textos.imagen}</p>
                <ReemplazarImagen
                  src={bloque.imagenUrl}
                  archivo={archivo}
                  onArchivo={(nuevo) => {
                    setArchivo(nuevo)
                    setAvisoImagen(false)
                  }}
                />
              </div>
            ) : null}

            <div className="border-linea flex items-center justify-between gap-4 border-t pt-5">
              <p className="t-small text-texto-secundario">
                {textos.ultimaActualizacion(fechaCorta(bloque.actualizadoEn))}
              </p>
              <div className="flex gap-3">
                <BotonPildora variante="ghost" disabled={!sucio || guardando} onClick={descartar}>
                  {textos.descartar}
                </BotonPildora>
                <BotonPildora type="submit" disabled={!sucio || guardando} aria-busy={guardando}>
                  {guardando ? textosAdmin.supuestos.guardando : textos.guardar}
                </BotonPildora>
              </div>
            </div>
            {errorGuardado ? (
              <p className="t-small text-red-700" role="alert">
                {errorGuardado}
              </p>
            ) : null}
            {avisoImagen ? (
              <div className="flex flex-wrap items-center gap-3">
                <p className="t-small text-red-700" role="alert">
                  {textos.imagenNoSubio}
                </p>
                <BotonPildora variante="ghost" disabled={guardando} onClick={() => void guardar()}>
                  {textosAdmin.supuestos.reintentar}
                </BotonPildora>
              </div>
            ) : null}
          </form>

          <aside className="border-linea flex w-(--spacing-panel-detalle) shrink-0 flex-col gap-4 border-l p-6">
            <p className="t-eyebrow text-texto-secundario">{textos.vista}</p>
            <div className="flex gap-2" role="group" aria-label={textos.vista}>
              <button
                type="button"
                aria-pressed={idioma === 'es'}
                className={
                  idioma === 'es'
                    ? 't-chip rounded-pill bg-negro px-3.5 py-2 text-crema'
                    : 't-chip border-linea rounded-pill border bg-blanco px-3.5 py-2 text-negro'
                }
                onClick={() => setIdioma('es')}
              >
                {textos.idiomaEs}
              </button>
              <button
                type="button"
                aria-pressed={idioma === 'en'}
                className={
                  idioma === 'en'
                    ? 't-chip rounded-pill bg-negro px-3.5 py-2 text-crema'
                    : 't-chip border-linea rounded-pill border bg-blanco px-3.5 py-2 text-negro'
                }
                onClick={() => setIdioma('en')}
              >
                {textos.idiomaEn}
              </button>
            </div>
            <div className="bg-crema-tono flex flex-col gap-3.5 rounded-admin p-5">
              {draft.visible ? (
                <>
                  {muestraImagen ? (
                    <div className="bg-crema-tono h-32 overflow-hidden rounded-btn">
                      {srcVista ? (
                        <PreviaAmpliable
                          src={srcVista}
                          alt={textos.altImagen}
                          className="block size-full border-0 bg-transparent p-0"
                        />
                      ) : null}
                    </div>
                  ) : null}
                  {bloqueUsaTitulo(bloque.clave) && tituloVista ? (
                  <p className="t-heading-card text-negro whitespace-pre-wrap">{tituloVista}</p>
                ) : null}
                  <p className="t-body text-negro whitespace-pre-wrap">{textoVista}</p>
                </>
              ) : (
                <p className="t-body text-negro">{textos.mostrarNota}</p>
              )}
            </div>
            {draft.visible ? (
            <p className="t-small text-texto-secundario">
              {idioma === 'en' ? textos.vistaNotaEn : textos.vistaNota}
            </p>
            ) : null}
          </aside>
        </>
      )}
    </Card>
    )}

      {modalAbierto ? (
        <ModalAdmin
          abierto
          titulo={textosAdmin.supuestos.descartarTitulo}
          onCerrar={() => {
            setPendiente(null)
            onCancelarSalida()
          }}
          pie={
            <>
              <BotonPildora
                variante="ghost"
                onClick={() => {
                  setPendiente(null)
                  onCancelarSalida()
                }}
              >
                {textosAdmin.supuestos.cancelar}
              </BotonPildora>
              <BotonPildora onClick={confirmarSalida}>{textos.descartar}</BotonPildora>
            </>
          }
        >
          <p className="t-control text-negro">{textosAdmin.supuestos.descartarCambios}</p>
        </ModalAdmin>
      ) : null}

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
    </>
  )
}
