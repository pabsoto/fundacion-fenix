import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCampaigns } from '@/hooks/useCampaigns';
import { ordenarCampanas } from '@/services/campaigns.service';
import { CampaignList } from './CampaignList';
import { CampaignDetail } from './CampaignDetail';
import { DEMO_SHOWCASE } from '@/lib/demo';
import { DemoBadge } from '@/components/ui/DemoBadge';

const CURRENT_YEAR = new Date().getFullYear();

export function Campaigns() {
  const { t } = useTranslation();
  const [year, setYear] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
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

  const selected =
    campaigns.find((campaign) => campaign.id === selectedId) ??
    campaigns.find((campaign) => campaign.fecha) ??
    null;

  function handleYearChange(next: number) {
    setYear(next);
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-stretch gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <div className="flex flex-col gap-3">
          {DEMO_SHOWCASE && <DemoBadge />}
          <h2 className="t-section text-negro">{t('campaigns.title')}</h2>
          <p className="t-body-lg text-negro">{t('campaigns.subtitle')}</p>
        </div>
        <CampaignList
          campaigns={campaigns}
          years={years}
          year={effectiveYear}
          selectedId={selected?.id ?? null}
          onYearChange={handleYearChange}
          onSelect={handleSelect}
        />
      </div>

      {selected && (
        <div ref={detalleRef} className="w-full scroll-mt-24">
          <CampaignDetail campaign={selected} />
        </div>
      )}
      {(isPending || isError) && (
        <p className="t-body text-negro" role="status">
          {isPending ? t('campaigns.loading') : t('campaigns.error')}
        </p>
      )}
    </div>
  );
}
