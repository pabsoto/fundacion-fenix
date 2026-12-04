import { useTranslation } from 'react-i18next';
import { Syringe } from 'lucide-react';
import { Chip } from '@/components/ui/Chip';
import { Photo } from '@/components/ui/Photo';
import { SafeRichText } from '@/components/ui/SafeRichText';
import { useInstitutionalContent } from '@/hooks/useInstitutionalContent';

export function Program() {
  const { t } = useTranslation();
  const { text, image, visible } = useInstitutionalContent();
  const encabezado = visible('programa_encabezado');
  const gratuidad = visible('programa_gratuidad');

  const tarjetaGratuidad = gratuidad ? (
    <div className="flex items-center gap-3.5 rounded-card bg-blanco py-4 pl-4 pr-4 shadow-lift lg:pr-6">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amarillo">
        <Syringe className="h-6 w-6 text-negro" aria-hidden />
      </div>
      <div>
        <p className="t-heading-card text-negro">{text('programa_gratuidad', 'titulo')}</p>
        <p className="t-body text-negro">{text('programa_gratuidad')}</p>
      </div>
    </div>
  ) : null;

  return (
    <div className="grid items-center gap-10 rounded-panel bg-naranja p-6 text-negro lg:grid-cols-2 lg:gap-16 lg:p-16">
      <div className="flex flex-col gap-6">
        <Chip variant="solid-crema">{t('program.chip')}</Chip>
        {encabezado && <h2 className="t-section text-blanco">{text('programa_encabezado', 'titulo')}</h2>}
        {encabezado && <p className="t-heading-lg text-blanco">{text('programa_encabezado')}</p>}
        {visible('programa_intro') && <p className="t-body-lg text-blanco">{text('programa_intro')}</p>}
        {visible('programa_alcance') && (
          <p className="t-body-lg text-blanco">
            <SafeRichText text={text('programa_alcance')} />
          </p>
        )}
        {visible('programa_igualdad') && (
          <div className="rounded-card bg-crema px-6 py-5">
            <p className="t-heading-card text-negro">{text('programa_igualdad')}</p>
          </div>
        )}
        {visible('programa_comunidades') && (
          <p className="t-body-lg text-blanco">{text('programa_comunidades')}</p>
        )}
        {!encabezado && tarjetaGratuidad}
      </div>

      {encabezado && (
        <div className="relative mx-auto w-full max-w-[460px] lg:mx-0 lg:justify-self-end">
          <Photo
            src={image('programa_encabezado') ?? '/images/programa-por-menos-de-ellos-sufriendo.jpg'}
            alt={t('program.photo_alt')}
            radius="panel"
            width={460}
            height={640}
            className="aspect-[460/640] h-auto w-full"
          />
          {tarjetaGratuidad && (
            <div className="absolute right-4 bottom-6 left-4 lg:right-auto">{tarjetaGratuidad}</div>
          )}
        </div>
      )}
    </div>
  );
}
