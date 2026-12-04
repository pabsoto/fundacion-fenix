import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { formatCampaignLabel, formatNumber } from '@/lib/format';
import type { Campaign } from '@/types';

/** Mismo corte que `lg` en la landing: por debajo, la lista de jornadas es un menú. */
const CONSULTA_LISTA_MOVIL = '(width < 64rem)';

function useListaMovil(): boolean {
  const [movil, setMovil] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(CONSULTA_LISTA_MOVIL).matches
      : false,
  );

  useEffect(() => {
    const media = window.matchMedia(CONSULTA_LISTA_MOVIL);
    const aplicar = () => setMovil(media.matches);
    aplicar();
    media.addEventListener('change', aplicar);
    return () => media.removeEventListener('change', aplicar);
  }, []);

  return movil;
}

const PAGE_SIZE = 5;

interface CampaignListProps {
  campaigns: Campaign[];
  years: number[];
  year: number;
  selectedId: string | null;
  expanded: boolean;
  onYearChange: (year: number) => void;
  onSelect: (id: string) => void;
  onExpand: () => void;
}

export function CampaignList({
  campaigns,
  years,
  year,
  selectedId,
  expanded,
  onYearChange,
  onSelect,
  onExpand,
}: CampaignListProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage;
  const movil = useListaMovil();
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);
  const visible = expanded ? campaigns : campaigns.slice(0, PAGE_SIZE);
  const remaining = Math.max(0, campaigns.length - PAGE_SIZE);
  const actual =
    campaigns.find((campaign) => campaign.id === selectedId) ?? campaigns[0] ?? null;

  useEffect(() => {
    setAbierto(false);
  }, [year]);

  useEffect(() => {
    if (!abierto) return;
    const cerrarSiFuera = (evento: PointerEvent) => {
      if (!menuRef.current?.contains(evento.target as Node)) setAbierto(false);
    };
    const cerrarConEscape = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') setAbierto(false);
    };
    document.addEventListener('pointerdown', cerrarSiFuera);
    document.addEventListener('keydown', cerrarConEscape);
    return () => {
      document.removeEventListener('pointerdown', cerrarSiFuera);
      document.removeEventListener('keydown', cerrarConEscape);
    };
  }, [abierto]);

  function elegir(id: string) {
    onSelect(id);
    setAbierto(false);
  }

  return (
    <div className="flex w-full flex-col gap-4 lg:w-[400px] lg:shrink-0">
      <div className="flex flex-col items-center gap-1.5 rounded-card bg-blanco p-6 text-center shadow-soft">
        <p className="t-heading-card text-negro">{t('campaigns.list_title')}</p>
        <p className="t-small text-negro">{t('campaigns.list_hint')}</p>
        <div
          className="flex flex-wrap justify-center gap-2 pt-2"
          role="group"
          aria-label={t('campaigns.years_label')}
        >
          {years.map((y) => {
            const active = y === year;
            return (
              <button
                key={y}
                type="button"
                aria-pressed={active}
                onClick={() => onYearChange(y)}
                className={cn(
                  'min-h-11 rounded-btn border px-5 py-2 t-nav transition-colors',
                  active
                    ? 'border-negro bg-negro text-crema'
                    : 'border-linea bg-blanco text-negro'
                )}
              >
                {y}
              </button>
            );
          })}
        </div>
      </div>

      {campaigns.length === 0 ? (
        <p className="t-body text-center text-negro">{t('campaigns.empty_year')}</p>
      ) : movil && actual ? (
        <div ref={menuRef} className="relative w-full">
          <div className="flex items-stretch gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-3.5 rounded-card bg-naranja py-3 pl-4 pr-4 text-negro">
              <FilaTexto
                campaign={actual}
                orden={String(campaigns.findIndex((item) => item.id === actual.id) + 1).padStart(2, '0')}
                lang={lang}
                lugar={lugarDe(actual, t)}
              />
            </div>
            <button
              type="button"
              className="flex w-12 shrink-0 items-center justify-center rounded-card bg-blanco text-negro shadow-soft"
              aria-expanded={abierto}
              aria-haspopup="listbox"
              aria-controls={menuId}
              aria-label={abierto ? t('campaigns.close_list') : t('campaigns.open_list')}
              onClick={() => setAbierto((valor) => !valor)}
            >
              <ChevronDown
                className={cn('h-5 w-5 transition-transform', abierto && 'rotate-180')}
                aria-hidden
              />
            </button>
          </div>
          {abierto && (
            <ul
              id={menuId}
              role="listbox"
              aria-label={t('campaigns.list_label')}
              className="absolute right-0 z-20 mt-2 flex max-h-80 w-full flex-col gap-2 overflow-y-auto rounded-card bg-crema p-2 shadow-lift"
            >
              {campaigns.map((campaign, index) => (
                <OpcionJornada
                  key={campaign.id}
                  campaign={campaign}
                  orden={String(index + 1).padStart(2, '0')}
                  selected={campaign.id === actual.id}
                  lang={lang}
                  lugar={lugarDe(campaign, t)}
                  onSelect={elegir}
                />
              ))}
            </ul>
          )}
        </div>
      ) : (
        <ul
          className="flex flex-col gap-3"
          role="listbox"
          aria-label={t('campaigns.list_label')}
        >
          {visible.map((campaign, index) => (
            <OpcionJornada
              key={campaign.id}
              campaign={campaign}
              orden={String(index + 1).padStart(2, '0')}
              selected={campaign.id === selectedId}
              lang={lang}
              lugar={lugarDe(campaign, t)}
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}

      {!movil && !expanded && remaining > 0 && (
        <Button
          type="button"
          variant="secondary"
          size="md"
          className="w-full"
          onClick={onExpand}
        >
          {remaining === 1
            ? t('campaigns.see_remaining_one')
            : t('campaigns.see_remaining', { count: remaining })}
        </Button>
      )}
    </div>
  );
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
        <span className="t-body-strong block truncate">{lugar}</span>
        <span className="t-small block">{formatCampaignLabel(campaign.year, campaign.months, lang)}</span>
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
          'flex min-h-11 w-full items-center gap-3.5 rounded-card py-3 pl-4 pr-5 text-left text-negro transition-colors',
          selected ? 'bg-naranja' : 'bg-blanco shadow-soft',
        )}
      >
        <FilaTexto campaign={campaign} orden={orden} lang={lang} lugar={lugar} />
        {selected ? (
          <ArrowRight className="h-5 w-5 shrink-0" aria-hidden />
        ) : (
          <span className="t-body-strong shrink-0">{formatNumber(campaign.total, lang)}</span>
        )}
      </button>
    </li>
  );
}
