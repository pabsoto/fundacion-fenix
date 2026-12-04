import { Trans, useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { GaleriaFotos } from '@/components/ui/GaleriaFotos';
import { formatCampaignLabel, formatNumber } from '@/lib/format';
import { SECTION_IDS } from '@/lib/constants';
import type { Campaign } from '@/types';

interface CampaignDetailProps {
  campaign: Campaign;
}

export function CampaignDetail({ campaign }: CampaignDetailProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage;
  const placeTitle = campaign.city
    ? t('campaigns.place', { place: campaign.place, city: campaign.city })
    : campaign.place;
  return (
    <div className="flex w-full flex-col items-start">
      <div className="rounded-t-btn bg-naranja px-6 py-2.5">
        <p className="t-body-strong text-negro">
          {formatCampaignLabel(campaign.year, campaign.months, lang)}
        </p>
      </div>

      <div className="w-full rounded-3xl bg-blanco px-5 py-6 shadow-lift lg:rounded-tl-btn lg:rounded-tr-panel lg:rounded-br-panel lg:rounded-bl-panel lg:p-8">
        <div className="pb-5">
          <h3 className="t-heading-md text-negro">{placeTitle}</h3>
        </div>

        <div className="flex flex-col gap-2 border-t border-linea py-4 lg:flex-row lg:items-center lg:gap-6 lg:py-5">
          <p className="t-body-strong text-negro lg:w-[168px] lg:shrink-0">
            {t('campaigns.total_label')}
          </p>
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="t-stat text-naranja">{formatNumber(campaign.total, lang)}</span>
            <span className="t-body-lg text-negro">{t('campaigns.sterilizations')}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-linea py-4 lg:flex-row lg:items-center lg:gap-6 lg:py-5">
          <p className="t-body-strong text-negro lg:w-[168px] lg:shrink-0">
            {t('campaigns.dogs_cats')}
          </p>
          <p className="t-body-lg text-negro">
            {t('campaigns.dogs_cats_value', {
              dogs: formatNumber(campaign.dogs, lang),
              cats: formatNumber(campaign.cats, lang),
            })}
          </p>
        </div>

        <div className="flex flex-col gap-2 border-t border-linea py-4 lg:flex-row lg:items-center lg:gap-6 lg:py-5">
          <p className="t-body-strong text-negro lg:w-[168px] lg:shrink-0">
            {t('campaigns.males_females')}
          </p>
          <p className="t-body-lg text-negro">
            {t('campaigns.males_females_value', {
              males: formatNumber(campaign.males, lang),
              females: formatNumber(campaign.females, lang),
            })}
          </p>
        </div>

        <div className="flex flex-col gap-2 border-t border-linea py-4 lg:flex-row lg:items-start lg:gap-6 lg:py-5">
          <p className="t-body-strong text-negro lg:w-[168px] lg:shrink-0">
            {t('campaigns.photos_label')}
          </p>
          <GaleriaFotos
            fotos={campaign.photos}
            textoAlt={(numero) =>
              t('campaigns.photo_alt', { place: placeTitle, number: numero })
            }
            textoPendiente={t('campaigns.photo_placeholder')}
          />
        </div>

        <div className="pt-5">
          <div className="flex flex-col items-start gap-4 rounded-card bg-amarillo px-5 py-6 lg:p-6">
            <p className="t-body text-negro">
              <Trans
                i18nKey="campaigns.sponsor_note"
                components={{ strong: <strong className="t-body-strong" /> }}
              />
            </p>
            <Button href={`#${SECTION_IDS.donate}`} variant="dark" size="md" className="w-full lg:w-auto">
              {t('campaigns.go_donate')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
