import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Calendar, ChevronDown, X } from 'lucide-react'
import { BotonPildora } from '@/components/admin/ui/BotonPildora'
import { CampoTexto } from '@/components/admin/ui/CampoTexto'
import { Interruptor } from '@/components/admin/ui/Interruptor'
import { ModalAdmin } from '@/components/admin/ui/ModalAdmin'
import { ZonaFotos, type FotoExistente } from '@/components/admin/ui/ZonaFotos'
import { TarjetaHistoria } from '@/sections/results/Stories'
import { textosAdmin } from '@/content/textos-admin'
import { medirFoto } from '@/lib/medir-foto'
import {
  validarHistoria,
  type DatosHistoria,
  type ErroresHistoria,
  type FormularioHistoria,
} from '@/schemas/historia'
import type { HistoriaAdmin } from '@/services/admin/historias.service'
import type { Story } from '@/types'

type HistoriaFormModalProps = {
  historia: HistoriaAdmin | null
  guardando: boolean
  error: string | null
  onCerrar: () => void
  onGuardar: (datos: DatosHistoria) => void
  /** En móvil ocupa toda la pantalla, igual que campañas y animales. */
  pantallaCompleta?: boolean
}

function PantallaHistoria({
  titulo,
  onCerrar,
  pie,
  children,
}: {
  titulo: string
  onCerrar: () => void
  pie?: ReactNode
  children: ReactNode
  abierto?: boolean
}) {
  return createPortal(
    <div className="bg-crema fixed inset-0 z-50 flex flex-col pt-[env(safe-area-inset-top,0px)]">
      <header className="flex items-center gap-3 px-4 py-1.5">
        <button
          type="button"
          className="border-linea flex size-11 items-center justify-center rounded-pill border"
          aria-label={textosAdmin.contenido.historiasForm.cerrar}
          onClick={onCerrar}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
        <h1 className="t-pantalla-movil text-negro">{titulo}</h1>
      </header>
      <div className="bg-linea h-px" />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-5 pb-4">{children}</div>
      <div className="border-linea bg-blanco flex items-center gap-3 border-t px-4 pt-3 pb-[max(2.125rem,env(safe-area-inset-bottom,0px))]">
        {pie}
      </div>
    </div>,
    document.body,
  )
}

function vacio(): FormularioHistoria {
  return {
    animalNombre: '',
    tituloEs: '',
    tituloEn: '',
    textoEs: '',
    textoEn: '',
    autorNombre: '',
    fechaHistoria: '',
    visible: false,
    foto: null,
  }
}

function desde(historia: HistoriaAdmin | null): FormularioHistoria {
  if (!historia) return vacio()
  return {
    animalNombre: historia.animalNombre,
    tituloEs: historia.tituloEs,
    tituloEn: historia.tituloEn,
    textoEs: historia.textoEs,
    textoEn: historia.textoEn,
    autorNombre: historia.autorNombre ?? '',
    fechaHistoria: historia.fechaHistoria,
    visible: historia.visible,
    foto: null,
  }
}

export function HistoriaFormModal({
  historia,
  guardando,
  error,
  onCerrar,
  onGuardar,
  pantallaCompleta = false,
}: HistoriaFormModalProps) {
  const textos = textosAdmin.contenido.historiasForm
  const baseId = useId()
  const [formulario, setFormulario] = useState<FormularioHistoria>(() => desde(historia))
  const [errores, setErrores] = useState<ErroresHistoria>({})
  const [idioma, setIdioma] = useState<'es' | 'en'>('es')
  const [local, setLocal] = useState<{ url: string; ancho?: number; alto?: number } | null>(null)
  const [fotoQuitada, setFotoQuitada] = useState(false)
  const [inglesAbierto, setInglesAbierto] = useState(false)
  const urlRef = useRef<string | null>(null)

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }
  }, [])

  function asignar<K extends keyof FormularioHistoria>(campo: K, valor: FormularioHistoria[K]) {
    setFormulario((previo) => ({ ...previo, [campo]: valor }))
  }

  async function alElegirFoto(archivos: File[]) {
    const archivo = archivos[0] ?? null
    if (archivo) setFotoQuitada(false)
    asignar('foto', archivo)
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    if (!archivo) {
      urlRef.current = null
      setLocal(null)
      return
    }
    const url = URL.createObjectURL(archivo)
    urlRef.current = url
    setLocal({ url })
    const medidas = await medirFoto(archivo)
    if (urlRef.current !== url) return
    if (medidas) setLocal({ url, ancho: medidas.ancho, alto: medidas.alto })
  }

  function guardar() {
    if (guardando) return
    const resultado = validarHistoria(formulario, Boolean(historia?.foto) && !fotoQuitada)
    if (!resultado.ok) {
      setErrores(resultado.errores)
      if (resultado.errores.tituloEn || resultado.errores.textoEn) setInglesAbierto(true)
      return
    }
    setErrores({})
    onGuardar({
      ...resultado.datos,
      quitarFoto: fotoQuitada && !resultado.datos.foto,
    })
  }

  const fotoGuardada = fotoQuitada ? null : (historia?.foto ?? null)
  const fotoUrl = local?.url ?? fotoGuardada?.url
  const vista: Story = {
    id: historia?.id ?? 'vista-previa',
    animalName: formulario.animalNombre,
    title: { es: formulario.tituloEs, en: formulario.tituloEn },
    text: { es: formulario.textoEs, en: formulario.textoEn },
    author: formulario.autorNombre.trim() || undefined,
    date: formulario.fechaHistoria,
    photo: fotoUrl,
    photoWidth: local?.ancho ?? fotoGuardada?.ancho,
    photoHeight: local?.alto ?? fotoGuardada?.alto,
  }
  const existentes: FotoExistente[] =
    fotoGuardada && !formulario.foto
      ? [{ clave: 'actual', src: fotoGuardada.url, nombre: textos.miniatura(historia?.animalNombre ?? '') }]
      : []
  const Marco = pantallaCompleta ? PantallaHistoria : ModalAdmin

  useEffect(() => {
    if (!pantallaCompleta) return
    function alTeclado(event: KeyboardEvent) {
      if (event.key === 'Escape' && !guardando) onCerrar()
    }
    document.addEventListener('keydown', alTeclado)
    return () => document.removeEventListener('keydown', alTeclado)
  }, [pantallaCompleta, guardando, onCerrar])

  return (
    <Marco
      abierto
      titulo={historia ? textos.editarTitulo : textos.nueva}
      onCerrar={() => {
        if (!guardando) onCerrar()
      }}
      pie={
        <>
          <BotonPildora variante="ghost" disabled={guardando} onClick={onCerrar}>
            {textosAdmin.supuestos.cancelar}
          </BotonPildora>
          <BotonPildora
            disabled={guardando}
            aria-busy={guardando}
            className={pantallaCompleta ? 'min-w-0 flex-1' : undefined}
            onClick={guardar}
          >
            {guardando
              ? textosAdmin.supuestos.guardando
              : historia
                ? textos.guardarCambios
                : textos.guardar}
          </BotonPildora>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          guardar()
        }}
      >
        <CampoTexto
          id={`${baseId}-animal`}
          etiqueta={textos.animal}
          valor={formulario.animalNombre}
          placeholder={textos.animalPlaceholder}
          error={errores.animalNombre}
          deshabilitado={guardando}
          onChange={(valor) => asignar('animalNombre', valor)}
        />
        <CampoTexto
          id={`${baseId}-titulo-es`}
          etiqueta={textos.titulo}
          valor={formulario.tituloEs}
          placeholder={textos.tituloPlaceholder}
          error={errores.tituloEs}
          idioma="es"
          deshabilitado={guardando}
          onChange={(valor) => asignar('tituloEs', valor)}
        />
        <CampoTexto
          id={`${baseId}-texto-es`}
          etiqueta={textos.texto}
          valor={formulario.textoEs}
          placeholder={textos.textoPlaceholder}
          multilinea
          error={errores.textoEs}
          idioma="es"
          deshabilitado={guardando}
          onChange={(valor) => asignar('textoEs', valor)}
        />
        <div className="rounded-btn border border-linea">
          <button
            type="button"
            className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-3.5 text-left"
            aria-expanded={inglesAbierto}
            aria-controls={`${baseId}-ingles`}
            onClick={() => setInglesAbierto((abierto) => !abierto)}
          >
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="t-nav text-negro">{textos.ingles}</span>
              <span className="t-small text-negro">{textos.inglesNota}</span>
            </span>
            <ChevronDown
              className={
                inglesAbierto
                  ? 'size-5 shrink-0 rotate-180 text-negro'
                  : 'size-5 shrink-0 text-negro'
              }
              aria-hidden="true"
            />
          </button>
          {inglesAbierto ? (
            <div id={`${baseId}-ingles`} className="flex flex-col gap-4 border-t border-linea px-5 py-4">
              <CampoTexto
                id={`${baseId}-titulo-en`}
                etiqueta={textos.tituloEn}
                valor={formulario.tituloEn}
                placeholder={textos.tituloEnPlaceholder}
                error={errores.tituloEn}
                idioma="en"
                deshabilitado={guardando}
                onChange={(valor) => asignar('tituloEn', valor)}
              />
              <CampoTexto
                id={`${baseId}-texto-en`}
                etiqueta={textos.textoEn}
                valor={formulario.textoEn}
                placeholder={textos.textoEnPlaceholder}
                multilinea
                error={errores.textoEn}
                idioma="en"
                deshabilitado={guardando}
                onChange={(valor) => asignar('textoEn', valor)}
              />
            </div>
          ) : null}
        </div>
        <CampoTexto
          id={`${baseId}-autor`}
          etiqueta={textos.autor}
          valor={formulario.autorNombre}
          placeholder={textos.autorPlaceholder}
          error={errores.autorNombre}
          deshabilitado={guardando}
          onChange={(valor) => asignar('autorNombre', valor)}
        />
        <CampoTexto
          id={`${baseId}-fecha`}
          etiqueta={textos.fecha}
          tipo="date"
          valor={formulario.fechaHistoria}
          placeholder={textos.fechaPlaceholder}
          error={errores.fechaHistoria}
          deshabilitado={guardando}
          icono={<Calendar className="size-4" aria-hidden="true" />}
          onChange={(valor) => asignar('fechaHistoria', valor)}
        />
        <div className="flex flex-col gap-2">
          <p className="t-chip text-negro">{textos.foto}</p>
          <ZonaFotos
            id={`${baseId}-foto`}
            texto={textos.foto}
            nota={textos.notaFoto}
            archivos={formulario.foto ? [formulario.foto] : []}
            existentes={existentes}
            onQuitarExistente={() => {
              setFotoQuitada(true)
              void alElegirFoto([])
            }}
            onArchivos={(archivos) => void alElegirFoto(archivos)}
          />
          {errores.foto ? (
            <p className="t-small text-naranja" role="alert">
              {errores.foto}
            </p>
          ) : null}
        </div>
        <Interruptor
          id={`${baseId}-visible`}
          etiqueta={textos.visible}
          nota={textos.visibleNota}
          activo={formulario.visible}
          onChange={(activo) => {
            if (!guardando) asignar('visible', activo)
          }}
        />
        <p className="t-small text-texto-secundario">{textos.notaAutorizacion}</p>
        {error ? (
          <p className="t-small text-naranja" role="alert">
            {error}
          </p>
        ) : null}

        <div className="border-linea flex flex-col gap-3 border-t pt-4">
          <p className="t-eyebrow text-texto-secundario">{textosAdmin.contenido.vista}</p>
          <div className="flex gap-2" role="group" aria-label={textosAdmin.contenido.vista}>
            <button
              type="button"
              aria-pressed={idioma === 'es'}
              className={
                idioma === 'es'
                  ? 't-chip rounded-pill bg-negro text-crema px-3.5 py-2'
                  : 't-chip border-linea rounded-pill bg-blanco text-negro border px-3.5 py-2'
              }
              onClick={() => setIdioma('es')}
            >
              {textosAdmin.contenido.idiomaEs}
            </button>
            <button
              type="button"
              aria-pressed={idioma === 'en'}
              className={
                idioma === 'en'
                  ? 't-chip rounded-pill bg-negro text-crema px-3.5 py-2'
                  : 't-chip border-linea rounded-pill bg-blanco text-negro border px-3.5 py-2'
              }
              onClick={() => setIdioma('en')}
            >
              {textosAdmin.contenido.idiomaEn}
            </button>
          </div>
          <TarjetaHistoria story={vista} lang={idioma} encajarFoto className="w-full" />
        </div>
      </form>
    </Marco>
  )
}
