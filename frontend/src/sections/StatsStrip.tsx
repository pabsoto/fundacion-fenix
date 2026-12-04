import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/Card';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { useStats } from '@/hooks/useStats';
import { useInstitutionalContent } from '@/hooks/useInstitutionalContent';
import { DEMO_SHOWCASE } from '@/lib/demo';
import { formatNumber } from '@/lib/format';

export function StatsStrip() {
  const { i18n } = useTranslation();
  const { data } = useStats();
  const { text, visible } = useInstitutionalContent();
  const total = (data?.caninos.total ?? 0) + (data?.felinos.total ?? 0);

  const stats = [
    {
      key: 'official-total',
      clave: 'estadistica_total_etiqueta',
      stat: formatNumber(total, i18n.resolvedLanguage),
      label: text('estadistica_total_etiqueta'),
    },
    {
      key: 'free-program',
      clave: 'estadistica_gratuidad',
      stat: text('estadistica_gratuidad', 'titulo'),
      label: text('estadistica_gratuidad'),
    },
    {
      key: 'foundation-year',
      clave: 'estadistica_fundacion',
      stat: text('estadistica_fundacion', 'titulo'),
      label: text('estadistica_fundacion'),
    },
    {
      key: 'pillars',
      clave: 'estadistica_pilares',
      stat: text('estadistica_pilares', 'titulo'),
      label: text('estadistica_pilares'),
    },
  ].filter((item) => visible(item.clave));

  if (stats.length === 0) return null;

  return (
    <section className="bg-crema pb-10 lg:pb-16">
      <div className="mx-auto w-full max-w-[1264px] px-4 lg:px-8">
        <Card radius="panel" className="px-5 py-6 max-lg:rounded-3xl lg:px-10 lg:py-8">
          {DEMO_SHOWCASE && (
            <div className="mb-5 flex justify-center">
              <DemoBadge />
            </div>
          )}
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-linea">
            {stats.map((item) => (
              <div
                key={item.key}
                className="flex flex-col items-start justify-start text-left lg:items-center lg:px-6 lg:py-2 lg:text-center"
              >
                <p className="t-stat text-naranja">{item.stat}</p>
                <p className="mt-1 t-body text-negro lg:mt-2">{item.label}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </section>
  );
}
