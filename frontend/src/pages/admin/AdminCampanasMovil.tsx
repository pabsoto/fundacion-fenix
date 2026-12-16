import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Cat,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  PawPrint,
  Plus,
  X,
} from 'lucide-react';
import { textosAdmin } from '@/content/textos-admin';
import { formatNumber } from '@/lib/format';
import type { PeriodoCampanas } from '@/services/admin/cifras-campanas';
import type { CampanaConTotales, PaginaCampanas } from '@/types/admin';
import { totalesDe } from '@/types/admin';
import { BotonPildora } from '@/components/admin/ui/BotonPildora';
import { FotosConVisor } from '@/components/admin/ui/FotoMarco';
import { etiquetaDeAmpliacion } from '@/components/admin/ui/etiquetaAmpliacion';
import { SearchInput } from '@/components/admin/ui/SearchInput';
import { SelectFiltro } from '@/components/admin/ui/SelectFiltro';
import { cn } from '@/lib/cn';

const MESES_CORTOS = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
] as const;

function fechaCorta(iso: string | null): string {
  if (!iso) return '';
  const [anio, mes, dia] = iso.split('-').map(Number);
  const nombre = mes ? MESES_CORTOS[mes - 1] : undefined;
  if (!anio || !dia || !nombre) return iso;
  return `${dia} ${nombre} ${anio}`;
}

function fuenteVisible(valor: string): string | null {
  if (
    valor.startsWith('blob:') ||
    valor.startsWith('data:') ||
    valor.startsWith('http') ||
    valor.startsWith('/')
  ) {
    return valor;
  }
  return null;
}

function TiraFotosCampana({ fotos }: { fotos: string[] }) {
  const pista = useRef<HTMLDivElement>(null);
  const [puedeIzquierda, setPuedeIzquierda] = useState(false);
  const [puedeDerecha, setPuedeDerecha] = useState(false);
  const ampliables = fotos.flatMap((foto, indice) => {
    const src = fuenteVisible(foto);
    return src ? [{ src, alt: textosAdmin.campanas.fotoNumero(indice + 1), indice }] : [];
  });

  function medir() {
    const nodo = pista.current;
    if (!nodo) return;
    setPuedeIzquierda(nodo.scrollLeft > 1);
    setPuedeDerecha(nodo.scrollLeft + nodo.clientWidth < nodo.scrollWidth - 1);
  }

  useEffect(() => {
    medir();
    const nodo = pista.current;
    if (!nodo || typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(medir);
    observador.observe(nodo);
    return () => observador.disconnect();
  }, [fotos.length]);

  function desplazar(direccion: -1 | 1) {
    const nodo = pista.current;
    if (!nodo) return;
    const foto = nodo.querySelector(':scope > *');
    const separacion = Number.parseFloat(getComputedStyle(nodo).columnGap) || 0;
    const paso = (foto?.getBoundingClientRect().width ?? 0) + separacion;
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nodo.scrollBy({ left: direccion * (paso || nodo.clientWidth), behavior: reducido ? 'auto' : 'smooth' });
  }

  const textosFotos = textosAdmin.nuevaCampana;

  return (
    <FotosConVisor fotos={ampliables}>
      {(abrir) => (
        <div className="relative min-w-0">
        <div
          ref={pista}
          onScroll={medir}
          className="tira-fotos-campana"
          data-ajusta={fotos.length <= 3 ? '' : undefined}
        >
          {fotos.length === 0
            ? [0, 1, 2].map((indice) => <span key={indice} className="bg-crema-tono rounded-btn" />)
            : fotos.map((foto, indice) => {
                const src = fuenteVisible(foto);
                const visor = ampliables.findIndex((item) => item.indice === indice);
                if (!src || visor < 0) {
                  return <span key={`${foto}-${indice}`} className="bg-crema-tono rounded-btn" />;
                }
                return (
                  <button
                    key={`${foto}-${indice}`}
                    type="button"
                    className="bg-crema-tono cursor-pointer overflow-hidden rounded-btn border-0 p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-negro"
                    aria-label={etiquetaDeAmpliacion(visor, ampliables.length)}
                    onClick={() => abrir(visor)}
                  >
                    <img src={src} alt="" className="size-full object-cover object-top" />
                  </button>
                );
              })}
        </div>
        {puedeIzquierda ? (
          <button
            type="button"
            aria-label={textosFotos.fotosAnteriores}
            onClick={() => desplazar(-1)}
            className="absolute top-1/2 left-1 z-10 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-naranja text-blanco shadow-soft"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
        ) : null}
        {puedeDerecha ? (
          <button
            type="button"
            aria-label={textosFotos.masFotos}
            onClick={() => desplazar(1)}
            className="absolute top-1/2 right-1 z-10 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-naranja text-blanco shadow-soft"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        ) : null}
        </div>
      )}
    </FotosConVisor>
  );
}

type AdminCampanasMovilProps = {
  datos: PaginaCampanas;
  periodo: PeriodoCampanas;
  onPeriodo: (periodo: PeriodoCampanas) => void;
  onCrear: () => void;
  onEditar: (campana: CampanaConTotales) => void;
  onReabrir: (campana: CampanaConTotales) => void;
  onCargarMas: () => void;
  cargandoMas: boolean;
  onExport: () => void;
  exportarDeshabilitado: boolean;
  tituloExportar?: string;
  busqueda: string;
  onBusqueda: (valor: string) => void;
  consulta: string;
  onLimpiarBusqueda: () => void;
  onLimpiarFiltros: () => void;
  seleccionId: string | null;
  onSeleccionar: (id: string | null) => void;
};

export function AdminCampanasMovil({
  datos,
  periodo,
  onPeriodo,
  onCrear,
  onEditar,
  onReabrir,
  onCargarMas,
  cargandoMas,
  onExport,
  exportarDeshabilitado,
  tituloExportar,
  busqueda,
  onBusqueda,
  consulta,
  onLimpiarBusqueda,
  onLimpiarFiltros,
  seleccionId,
  onSeleccionar,
}: AdminCampanasMovilProps) {
  const textos = textosAdmin.campanas;
  const [resumenAbierto, setResumenAbierto] = useState(false);
  const [abiertas, setAbiertas] = useState<string[]>(() => (seleccionId ? [seleccionId] : []));

  useEffect(() => {
    if (!seleccionId) return;
    setAbiertas((actual) => (actual.includes(seleccionId) ? actual : [...actual, seleccionId]));
  }, [seleccionId]);

  function alternar(id: string) {
    const abierta = abiertas.includes(id);
    const siguientes = abierta ? abiertas.filter((item) => item !== id) : [...abiertas, id];
    setAbiertas(siguientes);
    onSeleccionar(abierta ? (siguientes.at(-1) ?? null) : id);
  }
  const [fabCompacto, setFabCompacto] = useState(false);
  const hayFiltro = periodo.anio !== null || periodo.mes !== null;
  const totales = totalesDe(datos.contadores);
  const hayMas = datos.pagina < datos.totalPaginas;
  const periodoTexto = [periodo.mes ? textos.filtros.meses[periodo.mes - 1] : null, periodo.anio]
    .filter(Boolean)
    .join(' ');

  useEffect(() => {
    function alScroll() {
      setFabCompacto(window.scrollY > 8);
    }
    alScroll();
    window.addEventListener('scroll', alScroll, { passive: true });
    return () => window.removeEventListener('scroll', alScroll);
  }, []);

  return (
    <div className="flex min-w-0 flex-col gap-(--spacing-bloque-movil) pb-(--spacing-libre-fab)">
      <SearchInput
        className="h-(--size-control-admin) w-full"
        value={busqueda}
        onChange={onBusqueda}
        onClear={onLimpiarBusqueda}
        placeholder={textos.buscar}
        ariaLabel={textos.buscar}
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <SelectFiltro
            id="filtro-anio-campanas-movil"
            movil
            etiqueta={textos.filtros.anio}
            valor={periodo.anio === null ? null : String(periodo.anio)}
            textoValor={periodo.anio === null ? null : String(periodo.anio)}
            todosEtiqueta={textos.filtros.todosLosAnios}
            opciones={datos.anios.map((anio) => ({ valor: String(anio), etiqueta: String(anio) }))}
            disposicion="lista"
            onCambio={(valor) => onPeriodo({ ...periodo, anio: valor === null ? null : Number(valor) })}
          />
          <SelectFiltro
            id="filtro-mes-campanas-movil"
            movil
            etiqueta={textos.filtros.mes}
            valor={periodo.mes === null ? null : String(periodo.mes)}
            textoValor={periodo.mes === null ? null : (textosAdmin.resumen.meses[periodo.mes - 1] ?? null)}
            todosEtiqueta={textos.filtros.todosLosMeses}
            opciones={textosAdmin.resumen.meses.map((nombre, indice) => ({
              valor: String(indice + 1),
              etiqueta: nombre,
              atenuada: !datos.meses.includes(indice + 1),
            }))}
            disposicion="cuadricula"
            onCambio={(valor) => onPeriodo({ ...periodo, mes: valor === null ? null : Number(valor) })}
          />
          {hayFiltro ? (
            <button
              type="button"
              className="t-chip text-negro inline-flex min-h-11 items-center gap-1.5 px-1.5"
              onClick={onLimpiarFiltros}
            >
              {textos.filtros.limpiarCorto}
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <button
          type="button"
          className="border-negro bg-blanco flex size-11 shrink-0 items-center justify-center rounded-pill border disabled:opacity-50"
          aria-label={textos.exportar}
          title={tituloExportar ?? textos.exportar}
          disabled={exportarDeshabilitado}
          onClick={onExport}
        >
          <Download className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className={cn('flex flex-col', resumenAbierto && 'bg-crema-tono rounded-admin p-4')}>
        <button
          type="button"
          className="flex min-h-11 w-full items-center justify-between gap-2 text-left"
          aria-expanded={resumenAbierto}
          onClick={() => setResumenAbierto((abierto) => !abierto)}
        >
          <span className="flex min-w-0 items-baseline gap-2">
            <span className={cn('shrink-0', resumenAbierto ? 't-detalle text-naranja' : 't-marca text-negro')}>
              {formatNumber(totales.total, 'es')}
            </span>
            <span className="t-control text-negro">{textos.resumenLinea(datos.total)}</span>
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
                [textos.columnas.perrosMachos, datos.contadores.perrosMachos],
                [textos.columnas.perrosHembras, datos.contadores.perrosHembras],
                [textos.columnas.gatosMachos, datos.contadores.gatosMachos],
                [textos.columnas.gatosHembras, datos.contadores.gatosHembras],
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

      {datos.total === 0 && consulta ? (
        <div className="flex flex-col items-start gap-4">
          <p className="t-control text-negro">{textos.sinResultados(consulta)}</p>
          <BotonPildora variante="ghost" onClick={onLimpiarBusqueda}>
            {textos.limpiarBusqueda}
          </BotonPildora>
        </div>
      ) : null}

      {datos.total === 0 && !consulta ? (
        <div className="border-linea flex flex-col items-center gap-4 rounded-admin border px-6 py-10 text-center">
          <Calendar className="size-8" aria-hidden="true" />
          <p className="t-control text-negro">{textos.vacioTitulo}</p>
          <BotonPildora onClick={onCrear}>{textos.nuevaCorta}</BotonPildora>
        </div>
      ) : null}

      <ul className="flex min-w-0 flex-col gap-3">
        {datos.items.map((campana) => {
          const abierta = abiertas.includes(campana.id);
          const lugarFecha = [campana.lugar, fechaCorta(campana.fecha)].filter(Boolean).join(' · ');
          return (
            <li
              key={campana.id}
              className="border-negro bg-blanco shadow-tarjeta-movil min-w-0 rounded-admin border p-(--spacing-pagina-admin-movil)"
            >
              <button
                type="button"
                className="flex w-full items-center gap-3 text-left"
                aria-expanded={abierta}
                onClick={() => alternar(campana.id)}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="t-barra text-negro truncate">{campana.titulo}</span>
                  {lugarFecha ? <span className="t-nota text-negro truncate">{lugarFecha}</span> : null}
                </span>
                <span className="flex shrink-0 flex-col items-end">
                  <span className="t-foto text-negro">{textos.totalEtiqueta}</span>
                  <span className="t-total-tarjeta text-naranja">
                    {formatNumber(campana.totales.total, 'es')}
                  </span>
                </span>
                {abierta ? (
                  <ChevronUp className="size-5 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="size-5 shrink-0" aria-hidden="true" />
                )}
              </button>
              {abierta ? (
                <div className="border-linea mt-4 flex min-w-0 flex-col gap-4 border-t pt-4">
                  <TiraFotosCampana fotos={campana.fotos} />
                  <dl>
                    {(
                      [
                        [textos.columnas.perrosMachos, campana.perrosMachos, 'perro'],
                        [textos.columnas.perrosHembras, campana.perrosHembras, 'perro'],
                        [textos.columnas.gatosMachos, campana.gatosMachos, 'gato'],
                        [textos.columnas.gatosHembras, campana.gatosHembras, 'gato'],
                      ] as const
                    ).map(([etiqueta, valor, especie]) => (
                      <div
                        key={etiqueta}
                        className="border-linea flex h-dato-admin items-center justify-between border-b"
                      >
                        <dt className="t-nav text-negro flex items-center gap-2.5">
                          {especie === 'perro' ? (
                            <PawPrint className="size-4" aria-hidden="true" />
                          ) : (
                            <Cat className="size-4" aria-hidden="true" />
                          )}
                          {etiqueta}
                        </dt>
                        <dd className="t-nav text-negro">{formatNumber(valor, 'es')}</dd>
                      </div>
                    ))}
                  </dl>
                  <BotonPildora
                    variante="ghost"
                    className="w-full"
                    disabled={!campana.editable}
                    onClick={() => onEditar(campana)}
                  >
                    {textos.editarJornada}
                  </BotonPildora>
                  {campana.estado === 'cerrada' ? (
                    <>
                      <p className="t-small text-negro text-center">{textosAdmin.supuestos.campanaCerrada}</p>
                      <BotonPildora
                        variante="ghost"
                        className="w-full"
                        onClick={() => onReabrir(campana)}
                      >
                        {textos.reabrirCampana}
                      </BotonPildora>
                    </>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      {datos.total > 0 ? (
        <p className="t-nota text-negro text-center">
          {textos.mostrandoDe(datos.items.length, datos.total)}
          {periodoTexto ? ` · ${periodoTexto}` : ''}
        </p>
      ) : null}

      {hayMas ? (
        <BotonPildora variante="ghost" className="w-full" disabled={cargandoMas} onClick={onCargarMas}>
          {textos.cargarMas}
        </BotonPildora>
      ) : null}

      <button
        type="button"
        className={cn(
          'bg-naranja text-blanco shadow-fab-admin fixed z-30 flex items-center justify-center rounded-pill',
          'right-(--spacing-nav-movil-x) bottom-[calc(var(--spacing-fab-sobre-barra)+max(var(--spacing-barra-inferior-pb),env(safe-area-inset-bottom,0px)))]',
          fabCompacto ? 'size-14' : 'h-14 gap-2 pr-5 pl-4',
        )}
        onClick={onCrear}
      >
        <Plus className="size-5 shrink-0" aria-hidden="true" />
        {fabCompacto ? <span className="sr-only">{textos.nuevaCorta}</span> : <span className="t-nav">{textos.nuevaCorta}</span>}
      </button>
    </div>
  );
}
