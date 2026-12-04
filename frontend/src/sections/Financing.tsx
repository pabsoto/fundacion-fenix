import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Photo } from '@/components/ui/Photo';
import { SECTION_IDS } from '@/lib/constants';
import { SafeRichText } from '@/components/ui/SafeRichText';
import { useInstitutionalContent } from '@/hooks/useInstitutionalContent';

export function Financing() {
  const { t } = useTranslation();
  const { text, image, visible } = useInstitutionalContent();
  const intro = visible('financiamiento_intro');

  return (
    <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      {intro && (
      <Photo
        src={image('financiamiento_intro') ?? '/images/jornada-en-comunidad.jpg'}
        alt={t('financing.photo_alt')}
        radius="panel"
        width={520}
        height={600}
        className="mx-auto aspect-[520/600] h-auto w-full max-w-[520px] lg:mx-0"
      />
      )}

      <div className="flex flex-col gap-6">
        {intro && <h3 className="t-heading-lg text-negro">{text('financiamiento_intro', 'titulo')}</h3>}
        {intro && (
        <p className="t-body-lg text-negro">
          <SafeRichText text={text('financiamiento_intro')} />
        </p>
        )}
        {visible('financiamiento_impacto') && (
          <p className="t-body-lg text-negro">{text('financiamiento_impacto')}</p>
        )}
        {visible('financiamiento_llamado') && (
        <p className="t-body-lg text-negro">
          <SafeRichText text={text('financiamiento_llamado')} />
        </p>
        )}
        <div className="mt-2 lg:mt-8">
          <Button href={`#${SECTION_IDS.donate}`} variant="primary" size="lg" className="w-full lg:w-auto">
            {t('financing.donar_ahora')}
          </Button>
        </div>
      </div>
    </div>
  );
}
