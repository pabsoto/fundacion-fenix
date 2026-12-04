import { Trans, useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { GaleriaFotos } from '@/components/ui/GaleriaFotos';
import { formatCampaignFecha, formatNumber } from '@/lib/format';
import { SECTION_IDS } from '@/lib/constants';
import { cn } from '@/lib/cn';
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
  const fecha = formatCampaignFecha(campaign.fecha, campaign.year, campaign.months, lang);
  const titulo = textoVisible(campaign.tituloEs, campaign.tituloEn, lang);
  const descripcion = textoVisible(campaign.descripcionEs, campaign.descripcionEn, lang);
  return (
    <div className="w-full rounded-panel bg-blanco px-5 py-6 shadow-lift lg:p-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-x-10 lg:gap-y-6">
          <div className="order-1 lg:col-start-1 lg:row-start-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pb-5">
              <h3 className="t-heading-md text-negro">{placeTitle}</h3>
              {titulo && <p className="t-body text-negro">{titulo}</p>}
            </div>
            <FilaDato etiqueta={t('campaigns.total_label')}>
              <span className="t-stat text-naranja">{formatNumber(campaign.total, lang)}</span>
              <span className="t-body-lg text-negro">{t('campaigns.sterilizations')}</span>
            </FilaDato>
            <FilaDato etiqueta={t('campaigns.dogs_cats')}>
              <span className="t-body-lg text-negro">
                {t('campaigns.dogs_cats_value', {
                  dogs: formatNumber(campaign.dogs, lang),
                  cats: formatNumber(campaign.cats, lang),
                })}
              </span>
            </FilaDato>
            <FilaDato etiqueta={t('campaigns.males_females')}>
              <span className="t-body-lg text-negro">
                {t('campaigns.males_females_value', {
                  males: formatNumber(campaign.males, lang),
                  females: formatNumber(campaign.females, lang),
                })}
              </span>
            </FilaDato>
          </div>

          <div className="order-2 min-w-0 lg:col-start-2 lg:row-start-1">
            <GaleriaFotos
              titulo={
                <p className="t-body-strong text-negro">{t('campaigns.photos_label')}</p>
              }
              fotos={campaign.photos}
              textoAlt={(numero) =>
                t('campaigns.photo_alt', { place: placeTitle, number: numero })
              }
            />
          </div>

          {descripcion && (
            <p className="t-body order-3 whitespace-pre-line text-negro lg:col-span-2 lg:row-start-2">
              {descripcion}
            </p>
          )}

          <div
            className={cn(
              'order-5 lg:col-start-1',
              descripcion ? 'lg:row-start-3' : 'lg:row-start-2',
            )}
          >
            <div className="flex flex-row items-center gap-4 rounded-card bg-amarillo px-5 py-5 lg:px-6">
              <p className="t-body min-w-0 flex-1 text-negro">
                <Trans
                  i18nKey="campaigns.sponsor_note"
                  components={{ strong: <strong className="t-body-strong" /> }}
                />
              </p>
              <Button
                href={`#${SECTION_IDS.donate}`}
                variant="dark"
                size="md"
                className="shrink-0"
              >
                {t('campaigns.go_donate')}
              </Button>
            </div>
          </div>

          <div
            className={cn(
              'order-4 flex justify-end lg:col-start-2 lg:items-center',
              descripcion ? 'lg:row-start-3' : 'lg:row-start-2',
            )}
          >
            <p className="rounded-pill bg-naranja px-5 py-2.5 t-body-strong text-blanco">{fecha}</p>
          </div>
        </div>
    </div>
  );
}

function textoVisible(
  espanol: string | null | undefined,
  ingles: string | null | undefined,
  lang: string | undefined,
): string {
  const enIngles = lang?.startsWith('en') ?? false;
  const principal = (enIngles ? ingles : espanol)?.trim();
  const respaldo = (enIngles ? espanol : ingles)?.trim();
  return principal || respaldo || '';
}

function FilaDato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-linea py-4">
      <p className="t-body-strong text-negro">{etiqueta}</p>
      <div className="flex flex-wrap items-baseline gap-2.5">{children}</div>
    </div>
  );
}
