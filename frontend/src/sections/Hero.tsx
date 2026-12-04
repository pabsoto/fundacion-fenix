import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Pill } from '@/components/ui/Pill';
import { Photo } from '@/components/ui/Photo';
import { PawIcon } from '@/components/ui/icons';
import { SECTION_IDS } from '@/lib/constants';
import { useInstitutionalContent } from '@/hooks/useInstitutionalContent';

export function Hero() {
  const { t } = useTranslation();
  const { text, image, visible } = useInstitutionalContent();
  const principal = visible('hero_principal');
  const contexto = visible('hero_contexto');
  const title = text('hero_principal', 'titulo').split('\n');
  const context = text('hero_contexto').split('\n');

  return (
    <section id={SECTION_IDS.home} className="overflow-x-clip bg-crema pb-10 pt-6 lg:pb-20 lg:pt-14">
      <div className="mx-auto w-full max-w-[1264px] px-4 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
          <div className="flex flex-col gap-6 lg:gap-8">
            {contexto && <Chip>{text('hero_contexto', 'titulo')}</Chip>}
            {contexto && !principal && (
              <div className="flex flex-wrap gap-2">
                <Pill>{context[0]}</Pill>
                <Pill>{context[1]}</Pill>
              </div>
            )}

            {principal && (
              <h1 className="t-hero leading-tight text-negro">
                {title[0]}
                <br />
                {title[1]}
                <br />
                <span className="inline-block rounded-btn bg-amarillo px-4 pb-1">
                  {title[2]}
                </span>
              </h1>
            )}

            {principal && <p className="t-heading-md text-negro">{text('hero_principal')}</p>}

            <div className="grid grid-cols-2 gap-3 lg:flex lg:flex-wrap lg:gap-4">
              <Button variant="primary" size="lg" className="w-full px-3 lg:w-auto lg:px-8" href={`#${SECTION_IDS.donate}`}>
                {t('hero.donar')}
              </Button>
              <Button variant="secondary" size="lg" className="w-full px-3 lg:w-auto lg:px-8" href={`#${SECTION_IDS.collaborate}`}>
                {t('hero.como_ayudar')}
              </Button>
            </div>
          </div>

          {principal && (
          <div className="relative">
            <div className="absolute -top-1 right-2 h-[180px] w-[180px] rounded-full bg-amarillo lg:-top-8 lg:-right-8 lg:h-[340px] lg:w-[340px]" />
            <div className="absolute bottom-6 -left-1 h-10 w-10 rounded-full bg-naranja lg:bottom-20 lg:-left-4 lg:h-16 lg:w-16" />

            <PawIcon className="absolute right-1 bottom-3 size-12 rotate-[18deg] text-naranja-hover lg:right-0 lg:bottom-12 lg:size-[72px]" />
            <PawIcon className="absolute top-1 left-2 size-7 -rotate-[18deg] text-amarillo lg:top-0 lg:left-8 lg:size-10" />

            <div className="relative">
              <Photo
                src={image('hero_principal') ?? '/images/hero-perros.jpg'}
                alt={t('hero.alt')}
                radius="panel"
                width={1504}
                height={1230}
                fetchPriority="high"
                loading="eager"
                className="aspect-[1504/1230] h-auto w-full object-cover"
              />
              {contexto && (
                <>
                  <div className="absolute top-4 left-4">
                    <Pill>{context[0]}</Pill>
                  </div>
                  <div className="absolute bottom-4 left-4">
                    <Pill>{context[1]}</Pill>
                  </div>
                </>
              )}
            </div>
          </div>
          )}
        </div>
      </div>
    </section>
  );
}
