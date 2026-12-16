import { useEffect, useRef, useState } from 'react'
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Heart,
  Pencil,
  Plus,
  Trash2,
  User,
} from 'lucide-react'
import { BotonPildora } from '@/components/admin/ui/BotonPildora'
import { ConfirmarEliminarModal } from '@/components/admin/ui/ConfirmarEliminarModal'
import { MarcaEstado } from '@/components/admin/ui/MarcaEstado'
import { FotoMarco, FotosConVisor } from '@/components/admin/ui/FotoMarco'
import { etiquetaDeAmpliacion } from '@/components/admin/ui/etiquetaAmpliacion'
import { PanelDetalle, type FilaDetalle } from '@/components/admin/ui/PanelDetalle'
import { Paginacion } from '@/components/admin/ui/Paginacion'
import { SearchInput } from '@/components/admin/ui/SearchInput'
import { HistoriaFormModal } from '@/components/admin/HistoriaFormModal'
import { Card } from '@/components/ui/Card'
import { textosAdmin } from '@/content/textos-admin'
import { formatNumber } from '@/lib/format'
import { esPeticionCancelada } from '@/hooks/useBusquedaAdmin'
import { useVistaMovil } from '@/hooks/useVistaMovil'
import { TAMANO_PAGINA_ADMIN } from '@/types/admin'
import { cn } from '@/lib/cn'
import type { DatosHistoria } from '@/schemas/historia'
import { ErrorApiAdmin } from '@/services/admin/cliente-admin'
import {
  actualizarHistoria,
  eliminarHistoria,
  guardarHistoria,
  listarHistorias,
  reintentarFotoHistoria,
  reordenarHistorias,
  type GuardarHistoria,
  type HistoriaAdmin,
} from '@/services/admin/historias.service'

type Carga = 'cargando' | 'listo' | 'error'

type PendienteFoto = {
  id: string
  entrada: GuardarHistoria
  archivo: File | null
  publicar: boolean
}

const MESES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const

function fechaCorta(iso: string): string {
  const [anio, mes, dia] = iso.slice(0, 10).split('-').map(Number)
  const nombre = mes ? MESES[mes - 1] : undefined
  if (!anio || !dia || !nombre) return iso
  return `${dia} ${nombre} ${anio}`
}

function entradaDe(datos: DatosHistoria): GuardarHistoria {
  return {
    animalNombre: datos.animalNombre,
    tituloEs: datos.tituloEs,
    tituloEn: datos.tituloEn,
    textoEs: datos.textoEs,
    textoEn: datos.textoEn,
    autorNombre: datos.autorNombre,
    fechaHistoria: datos.fechaHistoria,
  }
}

function entradaDeHistoria(historia: HistoriaAdmin): GuardarHistoria {
  return {
    animalNombre: historia.animalNombre,
    tituloEs: historia.tituloEs,
    tituloEn: historia.tituloEn,
    textoEs: historia.textoEs,
    textoEn: historia.textoEn,
    autorNombre: historia.autorNombre,
    fechaHistoria: historia.fechaHistoria,
  }
}

export function PanelHistorias() {
  const movil = useVistaMovil()
  const textos = textosAdmin.contenido.historiasForm
  const [carga, setCarga] = useState<Carga>('cargando')
  const [intento, setIntento] = useState(0)
  const [historias, setHistorias] = useState<HistoriaAdmin[]>([])
  const [modal, setModal] = useState<HistoriaAdmin | null | 'nueva'>(null)
  const [confirmar, setConfirmar] = useState<HistoriaAdmin | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [borrando, setBorrando] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [errorModal, setErrorModal] = useState<string | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [errorBorrado, setErrorBorrado] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [pendiente, setPendiente] = useState<PendienteFoto | null>(null)
  const [reintentando, setReintentando] = useState(false)
  const [seleccionManualId, setSeleccionId] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')
  const ocupadoRef = useRef(false)

  useEffect(() => {
    const controlador = new AbortController()
    let vivo = true
    listarHistorias(controlador.signal)
      .then((lista) => {
        if (!vivo) return
        setHistorias(lista)
        setCarga('listo')
      })
      .catch((error: unknown) => {
        if (!vivo || esPeticionCancelada(error)) return
        setCarga('error')
      })
    return () => {
      vivo = false
      controlador.abort()
    }
  }, [intento])

  // La selección se deriva en el render: si la elegida ya no existe, cae en la primera.
  const seleccionId =
    seleccionManualId && historias.some((historia) => historia.id === seleccionManualId)
      ? seleccionManualId
      : (historias[0]?.id ?? null)

  useEffect(() => {
    if (!aviso) return
    const timer = window.setTimeout(() => setAviso(null), 4000)
    return () => window.clearTimeout(timer)
  }, [aviso])

  async function recargar() {
    try {
      const lista = await listarHistorias()
      setHistorias(lista)
      setCarga('listo')
    } catch (error: unknown) {
      if (esPeticionCancelada(error)) return
      setCarga('error')
    }
  }

  async function alGuardar(datos: DatosHistoria) {
    if (ocupadoRef.current) return
    ocupadoRef.current = true
    setGuardando(true)
    setErrorModal(null)
    const editando = modal && modal !== 'nueva' ? modal : null
    try {
      const resultado = await guardarHistoria({
        id: editando?.id,
        entrada: entradaDe(datos),
        visible: datos.visible,
        foto: datos.foto,
        tieneFoto: Boolean(editando?.foto) && !datos.quitarFoto,
        quitarFoto: datos.quitarFoto,
      })
      const id = resultado.historia?.id ?? editando?.id
      if (resultado.archivoPendiente || resultado.publicarPendiente) {
        if (id) {
          setPendiente({
            id,
            entrada: entradaDe(datos),
            archivo: resultado.archivoPendiente,
            publicar: resultado.publicarPendiente,
          })
        }
      } else {
        setPendiente(null)
        setAviso(textosAdmin.supuestos.guardado)
      }
      setModal(null)
      await recargar()
    } catch (error: unknown) {
      setErrorModal(
        error instanceof ErrorApiAdmin ? error.message : textosAdmin.supuestos.noGuardado,
      )
    } finally {
      ocupadoRef.current = false
      setGuardando(false)
    }
  }

  async function reintentar() {
    if (!pendiente || reintentando) return
    setReintentando(true)
    try {
      const resultado = await reintentarFotoHistoria({
        id: pendiente.id,
        entrada: pendiente.entrada,
        archivo: pendiente.archivo,
        publicar: pendiente.publicar,
      })
      if (resultado.archivoPendiente || resultado.publicarPendiente) {
        setPendiente({
          ...pendiente,
          archivo: resultado.archivoPendiente,
          publicar: resultado.publicarPendiente,
        })
      } else {
        setPendiente(null)
        setAviso(textosAdmin.supuestos.guardado)
        await recargar()
      }
    } catch {
      setErrorAccion(textosAdmin.supuestos.noGuardado)
    } finally {
      setReintentando(false)
    }
  }

  async function cambiarVisible(historia: HistoriaAdmin) {
    if (ocupadoRef.current) return
    ocupadoRef.current = true
    setOcupado(true)
    setErrorAccion(null)
    try {
      await actualizarHistoria(historia.id, {
        ...entradaDeHistoria(historia),
        visible: !historia.visible,
      })
      await recargar()
    } catch (error: unknown) {
      setErrorAccion(
        error instanceof ErrorApiAdmin ? error.message : textosAdmin.supuestos.noGuardado,
      )
    } finally {
      ocupadoRef.current = false
      setOcupado(false)
    }
  }

  async function confirmarBorrado() {
    if (!confirmar || borrando) return
    setBorrando(true)
    setErrorBorrado(null)
    try {
      await eliminarHistoria(confirmar.id)
      setConfirmar(null)
      setAviso(textosAdmin.supuestos.guardado)
      await recargar()
    } catch (error: unknown) {
      setErrorBorrado(
        error instanceof ErrorApiAdmin ? error.message : textosAdmin.supuestos.noGuardado,
      )
    } finally {
      setBorrando(false)
    }
  }

  async function mover(indice: number, direccion: -1 | 1) {
    const destino = indice + direccion
    if (destino < 0 || destino >= historias.length || ocupadoRef.current) return
    const ids = historias.map((historia) => historia.id)
    const [id] = ids.splice(indice, 1)
    if (!id) return
    ids.splice(destino, 0, id)
    ocupadoRef.current = true
    setOcupado(true)
    setErrorAccion(null)
    try {
      setHistorias(await reordenarHistorias(ids))
      setPagina(Math.floor(destino / TAMANO_PAGINA_ADMIN) + 1)
    } catch (error: unknown) {
      setErrorAccion(
        error instanceof ErrorApiAdmin ? error.message : textosAdmin.supuestos.noGuardado,
      )
    } finally {
      ocupadoRef.current = false
      setOcupado(false)
    }
  }

  const accionesBloqueadas = guardando || borrando || ocupado || reintentando
  const visibles = historias.filter((historia) => historia.visible).length
  const consulta = busqueda.trim().toLocaleLowerCase('es')
  const coincidencias = consulta
    ? historias.filter((historia) =>
        [historia.tituloEs, historia.animalNombre, historia.autorNombre ?? ''].some((campo) =>
          campo.toLocaleLowerCase('es').includes(consulta),
        ),
      )
    : historias
  const seleccionada = coincidencias.find((historia) => historia.id === seleccionId) ?? coincidencias[0] ?? null
  const totalPaginas = Math.max(1, Math.ceil(coincidencias.length / TAMANO_PAGINA_ADMIN))
  const paginaActual = Math.min(pagina, totalPaginas)
  const desde = (paginaActual - 1) * TAMANO_PAGINA_ADMIN
  const paginaHistorias = coincidencias.slice(desde, desde + TAMANO_PAGINA_ADMIN)

  function cambiarBusqueda(valor: string) {
    setBusqueda(valor)
    setPagina(1)
  }

  function irAPagina(nueva: number) {
    const inicio = (nueva - 1) * TAMANO_PAGINA_ADMIN
    setPagina(nueva)
    const historia = coincidencias[inicio]
    if (historia) setSeleccionId(historia.id)
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {pendiente ? (
        <div className="flex flex-wrap items-center gap-3" role="alert">
          <p className="t-small text-negro">
            {pendiente.archivo ? textosAdmin.supuestos.fotoNoSubio : textos.noSePublico}
          </p>
          <BotonPildora
            variante="ghost"
            disabled={reintentando}
            aria-busy={reintentando}
            onClick={() => void reintentar()}
          >
            {textosAdmin.supuestos.reintentar}
          </BotonPildora>
        </div>
      ) : null}
      {aviso ? (
        <p className="t-small text-negro" role="status">
          {aviso}
        </p>
      ) : null}
      {errorAccion ? (
        <p className="t-small text-naranja" role="alert">
          {errorAccion}
        </p>
      ) : null}

      {carga === 'cargando' && movil ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          <p className="sr-only">{textosAdmin.supuestos.cargando}</p>
          <div className="h-(--size-control-admin) animate-pulse rounded-card bg-crema-tono" />
          <div className="h-24 animate-pulse rounded-admin bg-crema-tono" />
          <div className="h-24 animate-pulse rounded-admin bg-crema-tono" />
        </div>
      ) : null}

      {carga === 'cargando' && !movil ? (
        <div className="@container/lienzo min-w-0">
          <Card
            radius="admin"
            elevated="panel"
            className="flex min-h-(--size-panel-vacio-admin) min-w-0 flex-col lienzo-fila:flex-row"
            aria-busy="true"
          >
            <p className="sr-only">{textosAdmin.supuestos.cargando}</p>
            <div className="flex min-w-0 flex-1 flex-col gap-3 px-3 py-4">
              <div className="h-(--size-control-admin) animate-pulse rounded-btn bg-crema-tono" />
              <div className="h-fila-admin animate-pulse rounded-btn bg-crema-tono" />
              <div className="h-fila-admin animate-pulse rounded-btn bg-crema-tono" />
              <div className="h-fila-admin animate-pulse rounded-btn bg-crema-tono" />
            </div>
            <div className="w-full shrink-0 border-t border-linea p-7 lienzo-fila:w-(--spacing-panel-detalle) lienzo-fila:border-t-0 lienzo-fila:border-l">
              <div className="h-foto-detalle animate-pulse rounded-btn bg-crema-tono" />
            </div>
          </Card>
        </div>
      ) : null}

      {carga === 'error' ? (
        <Card radius="admin" elevated="panel" className="flex flex-col items-start gap-3 p-6">
          <p className="t-body text-negro" role="alert">
            {textosAdmin.supuestos.error}
          </p>
          <BotonPildora
            variante="ghost"
            onClick={() => {
              setCarga('cargando')
              setIntento((valor) => valor + 1)
            }}
          >
            {textosAdmin.supuestos.reintentar}
          </BotonPildora>
        </Card>
      ) : null}

      {carga === 'listo' && movil ? (
        <HistoriasMovil
          historias={historias}
          coincidencias={coincidencias}
          paginaHistorias={paginaHistorias}
          busqueda={busqueda}
          onBusqueda={cambiarBusqueda}
          seleccionId={seleccionId}
          onSeleccionar={setSeleccionId}
          desde={coincidencias.length === 0 ? 0 : desde + 1}
          hasta={desde + paginaHistorias.length}
          totalFiltrado={coincidencias.length}
          pagina={paginaActual}
          totalPaginas={totalPaginas}
          onCambiarPagina={irAPagina}
          bloqueado={accionesBloqueadas}
          onCrear={() => setModal('nueva')}
          onEditar={(historia) => setModal(historia)}
          onVisible={(historia) => void cambiarVisible(historia)}
          onEliminar={(historia) => setConfirmar(historia)}
          onMover={(indice, direccion) => void mover(indice, direccion)}
        />
      ) : null}

      {carga === 'listo' && !movil ? (
        <div className="@container/lienzo min-w-0">
          <Card
            radius="admin"
            elevated="panel"
            className="flex min-w-0 flex-col lienzo-fila:flex-row lienzo-fila:items-stretch"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-4 px-3 py-4">
              <div className="flex min-w-0 items-center gap-4 px-3">
                <div className="flex min-w-0 shrink-0 items-baseline gap-3">
                  <h2 className="t-cuenta text-negro whitespace-nowrap">
                    {textosAdmin.contenido.historias}
                  </h2>
                  <p className="t-small text-texto-secundario whitespace-nowrap">
                    {textos.resumen(historias.length, visibles, historias.length - visibles)}
                  </p>
                </div>
                <SearchInput
                  className="h-(--size-toque-admin) min-w-0 flex-1"
                  value={busqueda}
                  onChange={cambiarBusqueda}
                  onClear={() => cambiarBusqueda('')}
                  placeholder={textos.buscar}
                  ariaLabel={textos.buscar}
                />
                <BotonPildora
                  className="shrink-0"
                  onClick={() => setModal('nueva')}
                  disabled={accionesBloqueadas}
                >
                  {textos.botonNueva}
                </BotonPildora>
              </div>
              {historias.length === 0 ? (
                <p className="t-body text-negro px-3" role="status">
                  {textos.vacio}
                </p>
              ) : coincidencias.length === 0 ? (
                <div className="flex flex-1 flex-col items-start gap-3 px-3">
                  <p className="t-body text-negro" role="status">
                    {textos.sinResultados(busqueda.trim())}
                  </p>
                  <BotonPildora variante="ghost" onClick={() => cambiarBusqueda('')}>
                    {textos.limpiarBusqueda}
                  </BotonPildora>
                </div>
              ) : (
                <div role="table" aria-label={textosAdmin.contenido.historias} className="flex flex-1 flex-col">
                  <div
                    role="row"
                    className="t-nota text-texto-secundario border-linea flex h-(--spacing-encabezado-tabla) items-center border-b px-3"
                  >
                    <span className="w-(--spacing-col-orden-historia) shrink-0" role="columnheader">
                      {textos.columnaOrden}
                    </span>
                    <span className="min-w-0 flex-1" role="columnheader">
                      {textos.columnaHistoria}
                    </span>
                    <span className="w-(--spacing-col-fecha-historia) shrink-0" role="columnheader">
                      {textos.columnaFecha}
                    </span>
                    <span className="w-(--spacing-col-estado-historia) shrink-0" role="columnheader">
                      {textos.columnaEstado}
                    </span>
                    <span
                      className="w-(--spacing-col-acciones-historia) shrink-0"
                      role="columnheader"
                    >
                      {textos.columnaAcciones}
                    </span>
                  </div>
                  <ul>
                    {paginaHistorias.map((historia, indiceLocal) => {
                      const indiceFiltro = desde + indiceLocal
                      const indice = historias.findIndex((item) => item.id === historia.id)
                      const activa = historia.id === seleccionId
                      return (
                        <li
                          key={historia.id}
                          role="row"
                          tabIndex={0}
                          aria-selected={activa}
                          onClick={() => setSeleccionId(historia.id)}
                          onKeyDown={(event) => {
                            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
                            event.preventDefault()
                            const salto = event.key === 'ArrowDown' ? 1 : -1
                            const destino = coincidencias[indiceFiltro + salto]
                            if (!destino) return
                            setSeleccionId(destino.id)
                            setPagina(Math.floor((indiceFiltro + salto) / TAMANO_PAGINA_ADMIN) + 1)
                          }}
                          className={cn(
                            'flex min-h-(--spacing-fila-admin) cursor-pointer items-center px-3',
                            activa ? 'rounded-btn bg-crema-tono' : 'border-linea border-b',
                          )}
                        >
                          <FilaHistoria
                            historia={historia}
                            indice={indice}
                            total={historias.length}
                            bloqueado={accionesBloqueadas}
                            onEditar={() => setModal(historia)}
                            onVisible={() => void cambiarVisible(historia)}
                            onEliminar={() => setConfirmar(historia)}
                            onMover={(direccion) => void mover(indice, direccion)}
                          />
                        </li>
                      )
                    })}
                  </ul>
                  <p className="t-nota text-texto-secundario px-3 pt-4">{textos.notaEliminar}</p>
                  <PieHistorias
                    className="mt-auto"
                    desde={desde + 1}
                    hasta={desde + paginaHistorias.length}
                    total={coincidencias.length}
                    pagina={paginaActual}
                    totalPaginas={totalPaginas}
                    onCambiar={irAPagina}
                  />
                </div>
              )}
            </div>
            {seleccionada ? (
              <PanelDetalle
                className="w-full border-t lienzo-fila:w-(--spacing-panel-detalle) lienzo-fila:border-t-0 lienzo-fila:border-l"
                titulo={seleccionada.tituloEs}
                subtitulo={textos.subtituloDetalle(
                  seleccionada.animalNombre,
                  fechaCorta(seleccionada.fechaHistoria),
                )}
                fotos={[
                  {
                    src: seleccionada.foto?.url ?? null,
                    etiqueta: textos.columnaFoto,
                    encajar: true,
                    imagenClassName: seleccionada.visible ? undefined : 'opacity-60',
                  },
                ]}
                accion={
                  <BotonPildora
                    variante="ghost"
                    disabled={accionesBloqueadas}
                    onClick={() => setModal(seleccionada)}
                  >
                    {textos.editarTitulo}
                  </BotonPildora>
                }
                cuerpo={
                  <p className="t-small text-negro max-h-(--size-texto-historia) overflow-y-auto whitespace-pre-wrap">
                    {seleccionada.textoEs}
                  </p>
                }
                filas={filasDeHistoria(seleccionada)}
              />
            ) : null}
          </Card>
        </div>
      ) : null}

      {modal !== null ? (
        <HistoriaFormModal
          historia={modal === 'nueva' ? null : modal}
          guardando={guardando}
          pantallaCompleta={movil}
          error={errorModal}
          onCerrar={() => {
            if (!guardando) {
              setModal(null)
              setErrorModal(null)
            }
          }}
          onGuardar={(datos) => void alGuardar(datos)}
        />
      ) : null}

      {confirmar ? (
        <ConfirmarEliminarModal
          titulo={textos.confirmarEliminarTitulo}
          cuerpo={textos.confirmarEliminar}
          detalle={confirmar.tituloEs}
          accion={textos.confirmarEliminarAccion}
          peligro
          borrando={borrando}
          error={errorBorrado}
          onCancelar={() => {
            if (!borrando) {
              setConfirmar(null)
              setErrorBorrado(null)
            }
          }}
          onConfirmar={() => void confirmarBorrado()}
        />
      ) : null}
    </div>
  )
}

function PieHistorias({
  desde,
  hasta,
  total,
  pagina,
  totalPaginas,
  onCambiar,
  className,
}: {
  desde: number
  hasta: number
  total: number
  pagina: number
  totalPaginas: number
  onCambiar: (pagina: number) => void
  className?: string
}) {
  if (total === 0) return null
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3 px-3', className)}>
      <p className="t-small text-negro">
        {textosAdmin.contenido.historiasForm.mostrando(desde, hasta, total)}
      </p>
      <Paginacion pagina={pagina} totalPaginas={totalPaginas} onCambiar={onCambiar} />
    </div>
  )
}

function filasDeHistoria(historia: HistoriaAdmin): FilaDetalle[] {
  const textos = textosAdmin.contenido.historiasForm
  const icono = 'size-4'
  return [
    {
      id: 'estado',
      icono: <Heart className={icono} aria-hidden="true" />,
      etiqueta: textos.columnaEstado,
      valor: (
        <MarcaEstado activo={historia.visible}>
          {historia.visible ? textos.estadoVisible : textos.estadoOculta}
        </MarcaEstado>
      ),
    },
    {
      id: 'autor',
      icono: <User className={icono} aria-hidden="true" />,
      etiqueta: textos.autorDetalle,
      valor: historia.autorNombre ?? textos.sinDato,
    },
    {
      id: 'fecha',
      icono: <Calendar className={icono} aria-hidden="true" />,
      etiqueta: textos.columnaFecha,
      valor: fechaCorta(historia.fechaHistoria),
      divisor: false,
    },
  ]
}

function inicialDe(nombre: string): string {
  const letra = Array.from(nombre.trim())[0]
  return letra ? letra.toLocaleUpperCase('es') : ''
}

function HistoriasMovil({
  historias,
  coincidencias,
  paginaHistorias,
  busqueda,
  onBusqueda,
  seleccionId,
  onSeleccionar,
  desde,
  hasta,
  totalFiltrado,
  pagina,
  totalPaginas,
  onCambiarPagina,
  bloqueado,
  onCrear,
  onEditar,
  onVisible,
  onEliminar,
  onMover,
}: {
  historias: HistoriaAdmin[]
  coincidencias: HistoriaAdmin[]
  paginaHistorias: HistoriaAdmin[]
  busqueda: string
  onBusqueda: (valor: string) => void
  seleccionId: string | null
  onSeleccionar: (id: string | null) => void
  desde: number
  hasta: number
  totalFiltrado: number
  pagina: number
  totalPaginas: number
  onCambiarPagina: (pagina: number) => void
  bloqueado: boolean
  onCrear: () => void
  onEditar: (historia: HistoriaAdmin) => void
  onVisible: (historia: HistoriaAdmin) => void
  onEliminar: (historia: HistoriaAdmin) => void
  onMover: (indice: number, direccion: -1 | 1) => void
}) {
  const textos = textosAdmin.contenido.historiasForm
  const [resumenAbierto, setResumenAbierto] = useState(false)
  const [fabCompacto, setFabCompacto] = useState(false)
  const [abiertas, setAbiertas] = useState<string[]>(() => (seleccionId ? [seleccionId] : []))
  const visibles = historias.filter((historia) => historia.visible).length

  useEffect(() => {
    if (!seleccionId) return
    setAbiertas((actual) => (actual.includes(seleccionId) ? actual : [...actual, seleccionId]))
  }, [seleccionId])

  function alternar(id: string) {
    const abierta = abiertas.includes(id)
    const siguientes = abierta ? abiertas.filter((item) => item !== id) : [...abiertas, id]
    setAbiertas(siguientes)
    onSeleccionar(abierta ? (siguientes.at(-1) ?? null) : id)
  }

  useEffect(() => {
    function alScroll() {
      setFabCompacto(window.scrollY > 8)
    }
    alScroll()
    window.addEventListener('scroll', alScroll, { passive: true })
    return () => window.removeEventListener('scroll', alScroll)
  }, [])

  return (
    <div className="flex flex-col gap-(--spacing-bloque-movil) pb-(--spacing-libre-fab)">
      {historias.length > 0 ? (
        <SearchInput
          className="h-(--size-control-admin) w-full"
          value={busqueda}
          onChange={onBusqueda}
          onClear={() => onBusqueda('')}
          placeholder={textos.buscar}
          ariaLabel={textos.buscar}
        />
      ) : null}

      {historias.length > 0 ? (
        <div className="bg-crema-tono flex flex-col rounded-admin py-3 pr-3 pl-4">
          <button
            type="button"
            className="flex min-h-11 w-full items-center gap-2.5 text-left"
            aria-expanded={resumenAbierto}
            onClick={() => setResumenAbierto((abierto) => !abierto)}
          >
            <span className="t-resumen-movil text-naranja shrink-0">
              {formatNumber(historias.length, 'es')}
            </span>
            <span className="t-control text-negro min-w-0 flex-1">
              {textos.resumenLinea(historias.length, visibles, historias.length - visibles)}
            </span>
            {resumenAbierto ? (
              <ChevronUp className="size-5 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="size-5 shrink-0" aria-hidden="true" />
            )}
          </button>
          {resumenAbierto ? (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(
                [
                  [textos.estadoVisible, visibles],
                  [textos.estadoOculta, historias.length - visibles],
                ] as const
              ).map(([etiqueta, valor]) => (
                <div key={etiqueta} className="bg-blanco flex flex-col gap-1 rounded-card p-3.5">
                  <p className="t-nota text-negro">{etiqueta}</p>
                  <p className="t-detalle text-negro">{formatNumber(valor, 'es')}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {historias.length === 0 ? (
        <div className="border-linea flex flex-col items-center gap-4 rounded-admin border px-6 py-10 text-center">
          <Heart className="size-8" aria-hidden="true" />
          <p className="t-control text-negro" role="status">
            {textos.vacio}
          </p>
          <BotonPildora onClick={onCrear} disabled={bloqueado}>
            {textos.botonNueva}
          </BotonPildora>
        </div>
      ) : null}

      {historias.length > 0 && coincidencias.length === 0 ? (
        <div className="flex flex-col items-start gap-4">
          <p className="t-control text-negro" role="status">
            {textos.sinResultados(busqueda.trim())}
          </p>
          <BotonPildora variante="ghost" onClick={() => onBusqueda('')}>
            {textos.limpiarBusqueda}
          </BotonPildora>
        </div>
      ) : null}

      <ul className="flex flex-col gap-3">
        {paginaHistorias.map((historia) => {
          const abierta = abiertas.includes(historia.id)
          const indice = historias.findIndex((item) => item.id === historia.id)
          return (
            <li
              key={historia.id}
              className="border-negro bg-blanco shadow-tarjeta-movil rounded-admin border p-4"
            >
              <button
                type="button"
                className="flex w-full items-center gap-3 text-left"
                aria-expanded={abierta}
                onClick={() => alternar(historia.id)}
              >
                <span className="t-body-strong text-negro w-6 shrink-0 text-center">
                  {indice + 1}
                </span>
                <AvatarHistoria
                  nombre={historia.animalNombre}
                  foto={historia.foto?.url ?? null}
                  apagada={!historia.visible}
                />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="t-nombre-movil text-negro truncate">{historia.tituloEs}</span>
                  <span className="t-nota text-negro truncate">{historia.animalNombre}</span>
                  <span className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'size-2.5 shrink-0 rounded-full border border-negro',
                        historia.visible ? 'bg-amarillo' : 'bg-transparent',
                      )}
                    />
                    <span className="t-nota text-negro">
                      {historia.visible ? textos.estadoVisible : textos.estadoOculta}
                    </span>
                  </span>
                </span>
                {abierta ? (
                  <ChevronUp className="size-5 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="size-5 shrink-0" aria-hidden="true" />
                )}
              </button>
              {abierta ? (
                <div className="border-linea mt-4 flex flex-col gap-4 border-t pt-4">
                  <FotoHistoria
                    src={historia.foto?.url ?? null}
                    etiqueta={textos.columnaFoto}
                    apagada={!historia.visible}
                  />
                  <p className="t-small text-negro max-h-(--size-texto-historia) overflow-y-auto whitespace-pre-wrap">
                    {historia.textoEs}
                  </p>
                  <dl>
                    {filasDeHistoria(historia).map((fila) => (
                      <div
                        key={fila.id}
                        className={cn(
                          'flex min-h-dato-admin items-center justify-between gap-3 py-2',
                          fila.divisor === false ? '' : 'border-linea border-b',
                        )}
                      >
                        <dt className="t-nav text-negro flex shrink-0 items-center gap-2.5">
                          {fila.icono}
                          {fila.etiqueta}
                        </dt>
                        <dd className="t-nav text-negro min-w-0 text-right">{fila.valor}</dd>
                      </div>
                    ))}
                  </dl>
                  <BotonPildora
                    variante="ghost"
                    className="w-full"
                    disabled={bloqueado}
                    onClick={() => onEditar(historia)}
                  >
                    {textos.editarTitulo}
                  </BotonPildora>
                  <div className="flex flex-wrap items-center gap-2">
                    <IconoAccion
                      etiqueta={
                        historia.visible
                          ? textos.ocultar(historia.tituloEs)
                          : textos.mostrar(historia.tituloEs)
                      }
                      className="size-11"
                      disabled={bloqueado}
                      onClick={() => onVisible(historia)}
                    >
                      {historia.visible ? (
                        <EyeOff className="size-4" aria-hidden="true" />
                      ) : (
                        <Eye className="size-4" aria-hidden="true" />
                      )}
                    </IconoAccion>
                    <IconoAccion
                      etiqueta={textos.eliminar(historia.tituloEs)}
                      className="size-11"
                      disabled={bloqueado}
                      onClick={() => onEliminar(historia)}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </IconoAccion>
                    <IconoAccion
                      etiqueta={textos.subir(historia.tituloEs)}
                      className="size-11"
                      disabled={bloqueado || indice === 0}
                      onClick={() => onMover(indice, -1)}
                    >
                      <ChevronUp className="size-4" aria-hidden="true" />
                    </IconoAccion>
                    <IconoAccion
                      etiqueta={textos.bajar(historia.tituloEs)}
                      className="size-11"
                      disabled={bloqueado || indice === historias.length - 1}
                      onClick={() => onMover(indice, 1)}
                    >
                      <ChevronDown className="size-4" aria-hidden="true" />
                    </IconoAccion>
                  </div>
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>

      {totalFiltrado > 0 ? (
        <p className="t-nota text-negro text-center">{textos.mostrando(desde, hasta, totalFiltrado)}</p>
      ) : null}
      {totalPaginas > 1 ? (
        <div className="flex justify-center">
          <Paginacion pagina={pagina} totalPaginas={totalPaginas} onCambiar={onCambiarPagina} />
        </div>
      ) : null}

      <button
        type="button"
        className={cn(
          'bg-naranja text-blanco shadow-fab-admin fixed z-30 flex items-center justify-center rounded-pill',
          'right-(--spacing-nav-movil-x) bottom-[calc(var(--spacing-fab-sobre-barra)+max(var(--spacing-barra-inferior-pb),env(safe-area-inset-bottom,0px)))]',
          fabCompacto ? 'size-14' : 'h-14 gap-2 pr-5 pl-4',
          'disabled:opacity-50',
        )}
        disabled={bloqueado}
        onClick={onCrear}
      >
        <Plus className="size-5 shrink-0" aria-hidden="true" />
        {fabCompacto ? (
          <span className="sr-only">{textos.nueva}</span>
        ) : (
          <span className="t-nav">{textos.nueva}</span>
        )}
      </button>
    </div>
  )
}

function AvatarHistoria({
  nombre,
  foto,
  apagada,
}: {
  nombre: string
  foto: string | null
  apagada: boolean
}) {
  const [rota, setRota] = useState(false)
  const src = rota ? null : foto

  return (
    <span className="bg-crema-tono flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full">
      {src ? (
        <img
          src={src}
          alt=""
          className={cn('size-full object-cover', apagada && 'opacity-60')}
          onError={() => setRota(true)}
        />
      ) : (
        <span className="t-inicial-movil text-negro">{inicialDe(nombre)}</span>
      )}
    </span>
  )
}

function FotoHistoria({
  src,
  etiqueta,
  apagada,
}: {
  src: string | null
  etiqueta: string
  apagada: boolean
}) {
  const fotos = src ? [{ src, alt: etiqueta }] : []

  return (
    <FotosConVisor fotos={fotos}>
      {(abrir) => (
        <FotoMarco
          src={src}
          etiqueta={etiqueta}
          encajar
          imagenClassName={apagada ? 'opacity-60' : undefined}
          className="flex-none"
          onAmpliar={src ? () => abrir(0) : undefined}
          etiquetaAmpliar={src ? etiquetaDeAmpliacion(0, 1) : undefined}
        />
      )}
    </FotosConVisor>
  )
}

function FilaHistoria({
  historia,
  indice,
  total,
  bloqueado,
  onEditar,
  onVisible,
  onEliminar,
  onMover,
}: {
  historia: HistoriaAdmin
  indice: number
  total: number
  bloqueado: boolean
  onEditar: () => void
  onVisible: () => void
  onEliminar: () => void
  onMover: (direccion: -1 | 1) => void
}) {
  const textos = textosAdmin.contenido.historiasForm
  const reordenar = (
    <div className="flex items-center gap-1">
      <IconoAccion
        etiqueta={textos.subir(historia.tituloEs)}
        className="size-(--size-reordenar-historia)"
        disabled={bloqueado || indice === 0}
        onClick={() => onMover(-1)}
      >
        <ChevronUp className="size-3.5" aria-hidden="true" />
      </IconoAccion>
      <IconoAccion
        etiqueta={textos.bajar(historia.tituloEs)}
        className="size-(--size-reordenar-historia)"
        disabled={bloqueado || indice === total - 1}
        onClick={() => onMover(1)}
      >
        <ChevronDown className="size-3.5" aria-hidden="true" />
      </IconoAccion>
    </div>
  )
  const acciones = (
    <div className="flex items-center gap-1">
      <IconoAccion
        etiqueta={textos.editar(historia.tituloEs)}
        className="size-(--size-reordenar-historia)"
        disabled={bloqueado}
        onClick={onEditar}
      >
        <Pencil className="size-3.5" aria-hidden="true" />
      </IconoAccion>
      <IconoAccion
        etiqueta={
          historia.visible ? textos.ocultar(historia.tituloEs) : textos.mostrar(historia.tituloEs)
        }
        className="size-(--size-reordenar-historia)"
        disabled={bloqueado}
        onClick={onVisible}
      >
        {historia.visible ? (
          <EyeOff className="size-3.5" aria-hidden="true" />
        ) : (
          <Eye className="size-3.5" aria-hidden="true" />
        )}
      </IconoAccion>
      <IconoAccion
        etiqueta={textos.eliminar(historia.tituloEs)}
        className="size-(--size-reordenar-historia)"
        disabled={bloqueado}
        onClick={onEliminar}
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
      </IconoAccion>
    </div>
  )

  return (
    <>
      <div className="flex w-(--spacing-col-orden-historia) shrink-0 items-center gap-2">
        <span className="t-body-strong text-negro">{indice + 1}</span>
        {reordenar}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="t-historia-fila text-negro truncate">{historia.tituloEs}</span>
        <span className="t-nota text-texto-secundario truncate">
          {textos.animalDe(historia.animalNombre)}
        </span>
      </div>
      <time
        className="t-small text-negro w-(--spacing-col-fecha-historia) shrink-0"
        dateTime={historia.fechaHistoria}
      >
        {fechaCorta(historia.fechaHistoria)}
      </time>
      <div className="w-(--spacing-col-estado-historia) shrink-0">
        <MarcaEstado activo={historia.visible}>
          {historia.visible ? textos.estadoVisible : textos.estadoOculta}
        </MarcaEstado>
      </div>
      <div className="flex w-(--spacing-col-acciones-historia) shrink-0">{acciones}</div>
    </>
  )
}

function IconoAccion({
  etiqueta,
  className,
  disabled,
  onClick,
  children,
}: {
  etiqueta: string
  className: string
  disabled: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'border-linea text-negro hover:bg-crema-tono focus-visible:outline-negro inline-flex items-center justify-center rounded-full border focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40',
        className,
      )}
    >
      {children}
    </button>
  )
}
