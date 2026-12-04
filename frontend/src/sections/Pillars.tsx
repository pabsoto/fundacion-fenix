import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/Card';
import { Photo } from '@/components/ui/Photo';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { FlameIcon } from '@/components/ui/icons';
import { useInstitutionalContent } from '@/hooks/useInstitutionalContent';

export function Pillars() {
  const { t } = useTranslation();
  const { text, image, visible } = useInstitutionalContent();

  const pillars = [
    {
      id: 'rehabilitation',
      clave: 'pilar_rehabilitacion',
      image: image('pilar_rehabilitacion') ?? '/images/pilar-rehabilitacion.jpg',
      alt: t('pillars.pilar1_alt'),
      title: text('pilar_rehabilitacion', 'titulo'),
      text: text('pilar_rehabilitacion'),
    },
    {
      id: 'education',
      clave: 'pilar_educacion',
      image: image('pilar_educacion') ?? '/images/pilar-educacion.jpg',
      alt: t('pillars.pilar2_alt'),
      title: text('pilar_educacion', 'titulo'),
      text: text('pilar_educacion'),
    },
    {
      id: 'sterilization',
      clave: 'pilar_esterilizacion',
      image: image('pilar_esterilizacion') ?? '/images/pilar-esterilizacion.jpg',
      alt: t('pillars.pilar3_alt'),
      title: text('pilar_esterilizacion', 'titulo'),
      text: text('pilar_esterilizacion'),
    },
  ].filter((pillar) => visible(pillar.clave));

  return (
    <div>
      {visible('pilares_intro') && (
      <SectionHeader
        className="mb-8 lg:mb-12"
        title={text('pilares_intro', 'titulo')}
        subtitle={text('pilares_intro')}
      />
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        {pillars.map((pillar) => (
          <Card
            key={pillar.id}
            data-pillar-id={pillar.id}
            radius="card"
            className="flex h-full flex-col items-center p-6 text-center lg:p-8"
          >
            <Photo
              src={pillar.image}
              alt={pillar.alt}
              radius="full"
              width={144}
              height={144}
              className="mb-6 h-36 w-36"
            />
            <h3 className="mb-4 t-heading-card text-negro">{pillar.title}</h3>
            <p className="t-body text-negro">{pillar.text}</p>
          </Card>
        ))}
      </div>

      {visible('pilares_futuro') && (
      <div className="mx-auto mt-12 flex max-w-[880px] flex-col items-center gap-4 text-center lg:mt-20 lg:flex-row lg:items-start lg:text-left">
        <FlameIcon className="h-9 w-9 shrink-0 lg:mt-1" />
        <p className="t-body-lg text-negro">{text('pilares_futuro')}</p>
      </div>
      )}
    </div>
  );
}
