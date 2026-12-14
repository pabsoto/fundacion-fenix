import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatCampaignMonth, formatNumber } from '@/lib/format';
import type { Campaign } from '@/types';

interface CampaignListProps {
  campaigns: Campaign[];
  years: number[];
  year: number;
  selectedId: string | null;
  onYearChange: (year: number) => void;
  onSelect: (id: string) => void;
}

export function CampaignList({
  campaigns,
  years,
  year,
  selectedId,
  onYearChange,
  onSelect,
}: CampaignListProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage;
  const anioMenuId = useId();
  const jornadaMenuId = useId();
  const anioRef = useRef<HTMLDivElement>(null);
  const jornadaRef = useRef<HTMLDivElement>(null);
  const anioBtnRef = useRef<HTMLButtonElement>(null);
  const jornadaBtnRef = useRef<HTMLButtonElement>(null);
  const focoTeclado = useRef<'anio' | 'jornada' | null>(null);
  const [anioAbierto, setAnioAbierto] = useState(false);
  const [jornadaAbierta, setJornadaAbierta] = useState(false);

  const actual =
    campaigns.find((campaign) => campaign.id === selectedId) ??
    campaigns.find((campaign) => campaign.fecha) ??
    campaigns[0] ??
    null;
  const ordenActual = actual
    ? String(campaigns.findIndex((item) => item.id === actual.id) + 1).padStart(2, '0')
    : '';

  // Al cambiar de año o de campaña se cierran los menús (ajuste de estado durante el render).
  const [contexto, setContexto] = useState({ year, selectedId });
  if (contexto.year !== year || contexto.selectedId !== selectedId) {
    setContexto({ year, selectedId });
    setAnioAbierto(false);
    setJornadaAbierta(false);
  }

  useEffect(() => {
    if (!anioAbierto && !jornadaAbierta) return;
    const cerrarSiFuera = (evento: PointerEvent) => {
      const nodo = evento.target as Node;
      if (anioAbierto && anioRef.current && !anioRef.current.contains(nodo)) {
        setAnioAbierto(false);
      }
      if (jornadaAbierta && jornadaRef.current && !jornadaRef.current.contains(nodo)) {
        setJornadaAbierta(false);
      }
    };
    const cerrarConEscape = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape') return;
      evento.preventDefault();
      if (jornadaAbierta) {
        setJornadaAbierta(false);
        jornadaBtnRef.current?.focus();
        return;
      }
      if (anioAbierto) {
        setAnioAbierto(false);
        anioBtnRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', cerrarSiFuera);
    document.addEventListener('keydown', cerrarConEscape);
    return () => {
      document.removeEventListener('pointerdown', cerrarSiFuera);
      document.removeEventListener('keydown', cerrarConEscape);
    };
  }, [anioAbierto, jornadaAbierta]);

  useEffect(() => {
    if (!anioAbierto || focoTeclado.current !== 'anio') return;
    focoTeclado.current = null;
    const marco = requestAnimationFrame(() => enfocarOpcion(anioRef.current));
    return () => cancelAnimationFrame(marco);
  }, [anioAbierto]);

  useEffect(() => {
    if (!jornadaAbierta || focoTeclado.current !== 'jornada') return;
    focoTeclado.current = null;
    const marco = requestAnimationFrame(() => enfocarOpcion(jornadaRef.current));
    return () => cancelAnimationFrame(marco);
  }, [jornadaAbierta]);

  function alternarAnio() {
    setJornadaAbierta(false);
    setAnioAbierto((valor) => !valor);
  }

  function alternarJornada() {
    setAnioAbierto(false);
    setJornadaAbierta((valor) => !valor);
  }

  function elegirAnio(siguiente: number) {
    onYearChange(siguiente);
    setAnioAbierto(false);
    anioBtnRef.current?.focus();
  }

  function elegirJornada(id: string) {
    onSelect(id);
    setJornadaAbierta(false);
    jornadaBtnRef.current?.focus();
  }

  return (
    <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto lg:justify-end">
      <div ref={anioRef} className="relative w-full sm:w-auto">
        <button
          ref={anioBtnRef}
          type="button"
          className="inline-flex h-12 w-full items-center justify-between gap-3 rounded-pill bg-negro px-6 text-crema sm:w-auto"
          aria-expanded={anioAbierto}
          aria-haspopup="listbox"
          aria-controls={anioMenuId}
          onClick={alternarAnio}
          onKeyDown={(evento) => {
            if (evento.key === 'ArrowDown') {
              evento.preventDefault();
              focoTeclado.current = 'anio';
              setJornadaAbierta(false);
              setAnioAbierto(true);
            }
          }}
        >
          <span className="t-nav">{t('campaigns.year_button', { year })}</span>
          <ChevronDown
            className={cn('h-5 w-5 shrink-0 transition-transform', anioAbierto && 'rotate-180')}
            aria-hidden
          />
        </button>
        {anioAbierto && (
          <ul
            id={anioMenuId}
            role="listbox"
            aria-label={t('campaigns.years_label')}
            className="absolute left-0 z-30 mt-2 flex max-h-80 w-full min-w-full flex-col gap-1 overflow-y-auto rounded-card bg-blanco p-2 shadow-lift"
            onKeyDown={moverEntreOpciones}
          >
            {years.map((opcion) => {
              const activo = opcion === year;
              return (
                <li key={opcion} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={activo}
                    onClick={() => elegirAnio(opcion)}
                    className={cn(
                      'flex min-h-11 w-full items-center rounded-btn px-4 text-left t-nav transition-colors',
                      activo ? 'bg-negro text-crema' : 'text-negro hover:bg-crema',
                    )}
                  >
                    {opcion}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {campaigns.length === 0 || !actual ? (
        <p className="t-body text-negro sm:max-w-xs">{t('campaigns.empty_year')}</p>
      ) : (
        <div ref={jornadaRef} className="relative w-full sm:w-auto sm:min-w-80">
          <button
            ref={jornadaBtnRef}
            type="button"
            className="flex h-12 w-full items-stretch gap-2 bg-transparent p-0 text-left sm:min-w-80"
            aria-expanded={jornadaAbierta}
            aria-haspopup="listbox"
            aria-controls={jornadaMenuId}
            aria-label={`${
              jornadaAbierta ? t('campaigns.close_list') : t('campaigns.open_list')
            }. ${ordenActual} ${lugarDe(actual, t)} ${formatCampaignMonth(actual.year, actual.months, lang)}`}
            onClick={alternarJornada}
            onKeyDown={(evento) => {
              if (evento.key === 'ArrowDown') {
                evento.preventDefault();
                focoTeclado.current = 'jornada';
                setAnioAbierto(false);
                setJornadaAbierta(true);
              }
            }}
          >
            <span className="flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-pill bg-naranja px-5 text-blanco">
              <span className="t-small shrink-0">{ordenActual}</span>
              <span className="t-body-strong min-w-0 truncate">{lugarDe(actual, t)}</span>
              <span className="shrink-0" aria-hidden>
                |
              </span>
              <span className="t-small shrink-0">
                {formatCampaignMonth(actual.year, actual.months, lang)}
              </span>
            </span>
            <span className="flex aspect-square h-full shrink-0 items-center justify-center rounded-card bg-blanco text-negro shadow-soft">
              <ChevronDown
                className={cn('h-5 w-5 transition-transform', jornadaAbierta && 'rotate-180')}
                aria-hidden
              />
            </span>
          </button>
          {jornadaAbierta && (
            <ul
              id={jornadaMenuId}
              role="listbox"
              aria-label={t('campaigns.list_label')}
              className="absolute right-0 z-30 mt-2 flex max-h-80 w-full min-w-full flex-col gap-1.5 overflow-y-auto rounded-card bg-crema p-2 shadow-lift sm:w-max sm:min-w-[380px]"
              onKeyDown={moverEntreOpciones}
            >
              {campaigns.map((campaign, index) => (
                <OpcionJornada
                  key={campaign.id}
                  campaign={campaign}
                  orden={String(index + 1).padStart(2, '0')}
                  selected={campaign.id === actual.id}
                  lang={lang}
                  lugar={lugarDe(campaign, t)}
                  onSelect={elegirJornada}
                />
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function enfocarOpcion(raiz: HTMLElement | null) {
  const seleccionada = raiz?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]');
  const primera = raiz?.querySelector<HTMLElement>('[role="option"]');
  (seleccionada ?? primera)?.focus();
}

function moverEntreOpciones(evento: React.KeyboardEvent<HTMLElement>) {
  const opciones = Array.from(evento.currentTarget.querySelectorAll<HTMLElement>('[role="option"]'));
  if (opciones.length === 0) return;
  const indice = opciones.indexOf(document.activeElement as HTMLElement);
  let siguiente: number;
  if (evento.key === 'ArrowDown') siguiente = Math.min(opciones.length - 1, indice < 0 ? 0 : indice + 1);
  else if (evento.key === 'ArrowUp') siguiente = Math.max(0, indice < 0 ? 0 : indice - 1);
  else if (evento.key === 'Home') siguiente = 0;
  else if (evento.key === 'End') siguiente = opciones.length - 1;
  else return;
  evento.preventDefault();
  opciones[siguiente]?.focus();
}

function lugarDe(campaign: Campaign, t: TFunction) {
  return campaign.city
    ? t('campaigns.place', { place: campaign.place, city: campaign.city })
    : campaign.place;
}

function FilaTexto({
  campaign,
  orden,
  lang,
  lugar,
}: {
  campaign: Campaign;
  orden: string;
  lang: string | undefined;
  lugar: string;
}) {
  return (
    <>
      <span className="t-small w-6 shrink-0">{orden}</span>
      <span className="min-w-0 flex-1">
        <span className="t-body-strong block truncate leading-tight">{lugar}</span>
        <span className="t-small block leading-tight">
          {formatCampaignMonth(campaign.year, campaign.months, lang)}
        </span>
      </span>
    </>
  );
}

function OpcionJornada({
  campaign,
  orden,
  selected,
  lang,
  lugar,
  onSelect,
}: {
  campaign: Campaign;
  orden: string;
  selected: boolean;
  lang: string | undefined;
  lugar: string;
  onSelect: (id: string) => void;
}) {
  return (
    <li role="presentation">
      <button
        type="button"
        role="option"
        aria-selected={selected}
        onClick={() => onSelect(campaign.id)}
        className={cn(
          'flex w-full items-center gap-3 rounded-card border-0 py-1.5 pr-4 pl-4 text-left',
          selected ? 'bg-naranja text-blanco' : 'bg-blanco text-negro shadow-soft',
        )}
      >
        <FilaTexto campaign={campaign} orden={orden} lang={lang} lugar={lugar} />
        <span className="t-body-strong shrink-0">{formatNumber(campaign.total, lang)}</span>
      </button>
    </li>
  );
}
