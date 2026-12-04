import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCampaigns } from '@/hooks/useCampaigns';
import { ordenarCampanas } from '@/services/campaigns.service';
import { CampaignList } from './CampaignList';
import { CampaignDetail } from './CampaignDetail';
import { useStats } from '@/hooks/useStats';
import { formatNumber } from '@/lib/format';
import { DEMO_SHOWCASE } from '@/lib/demo';
import { DemoBadge } from '@/components/ui/DemoBadge';

const CURRENT_YEAR = new Date().getFullYear();

export function Campaigns() {
  const { t, i18n } = useTranslation();
  const [year, setYear] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const detalleRef = useRef<HTMLDivElement>(null);
  const seleccionUsuario = useRef(false);

  const { data: campaignsData = [], isPending, isError } = useCampaigns();
  const allCampaigns = useMemo(() => ordenarCampanas(campaignsData), [campaignsData]);
  const latest = allCampaigns.find((campaign) => campaign.fecha) ?? null;
  const years = useMemo(() => {
    const officialYears = [
      ...new Set(allCampaigns.filter((campaign) => campaign.year > 0).map((campaign) => campaign.year)),
    ].sort((a, b) => b - a);
    return officialYears.length > 0
      ? officialYears
      : [CURRENT_YEAR, CURRENT_YEAR - 1, CURRENT_YEAR - 2];
  }, [allCampaigns]);
  const effectiveYear =
    year != null && years.includes(year) ? year : (latest?.year ?? years[0]);
  const campaigns = allCampaigns.filter((campaign) => campaign.year === effectiveYear);
  const { data: stats } = useStats();
  const accumulated = (stats?.caninos.total ?? 0) + (stats?.felinos.total ?? 0);

  const selected =
    campaigns.find((campaign) => campaign.id === selectedId) ??
    campaigns.find((campaign) => campaign.fecha) ??
    null;

  function handleYearChange(next: number) {
    setYear(next);
    setExpanded(false);
    setSelectedId(null);
  }

  function handleSelect(id: string) {
    seleccionUsuario.current = true;
    setSelectedId(id);
  }

  useEffect(() => {
    if (!seleccionUsuario.current) return;
    seleccionUsuario.current = false;
    const estrecho = window.matchMedia('(max-width: 1023px)').matches;
    if (!estrecho) return;
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    detalleRef.current?.scrollIntoView({
      behavior: reducido ? 'auto' : 'smooth',
      block: 'start',
    });
  }, [selected?.id]);

  return (
    <div className="flex flex-col gap-7 lg:gap-12">
      <div className="flex flex-col items-start gap-5 lg:flex-row lg:justify-between lg:gap-6">
        <div className="flex flex-col gap-3">
          {DEMO_SHOWCASE && <DemoBadge />}
          <h2 className="t-section text-negro">{t('campaigns.title')}</h2>
          <p className="t-body-lg text-negro">{t('campaigns.subtitle')}</p>
        </div>
        <div className="flex w-full flex-col items-center gap-1 rounded-card bg-blanco px-5 py-5 shadow-soft lg:w-auto lg:px-9">
          <p className="t-stat text-naranja">{formatNumber(accumulated, i18n.resolvedLanguage)}</p>
          <p className="t-small text-center text-negro">{t('campaigns.accumulated_label')}</p>
        </div>
      </div>

      <div className="flex w-full flex-col items-start gap-6 lg:flex-row lg:gap-8">
        <CampaignList
          campaigns={campaigns}
          years={years}
          year={effectiveYear}
          selectedId={selected?.id ?? null}
          expanded={expanded}
          onYearChange={handleYearChange}
          onSelect={handleSelect}
          onExpand={() => setExpanded(true)}
        />
        {selected && (
          <div ref={detalleRef} className="min-w-0 w-full flex-1 scroll-mt-24">
            <CampaignDetail campaign={selected} />
          </div>
        )}
        {(isPending || isError) && (
          <p className="t-body text-negro" role="status">
            {isPending ? t('campaigns.loading') : t('campaigns.error')}
          </p>
        )}
      </div>
    </div>
  );
}
