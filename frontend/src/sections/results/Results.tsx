import { SectionHeader } from '@/components/ui/SectionHeader';
import { ResultsOverview } from './ResultsOverview';
import { Stories } from './Stories';
import { useInstitutionalContent } from '@/hooks/useInstitutionalContent';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { DEMO_SHOWCASE } from '@/lib/demo';

export function Results() {
  const { text, visible } = useInstitutionalContent();

  return (
    <div className="flex flex-col">
      {visible('resultados_intro') && (
      <div className="flex flex-col items-center gap-4">
        {DEMO_SHOWCASE && <DemoBadge />}
        <SectionHeader
          className="mb-0"
          title={text('resultados_intro', 'titulo')}
          subtitle={text('resultados_intro')}
        />
      </div>
      )}
      <div className={visible('resultados_intro') ? 'mt-6 lg:mt-8' : undefined}>
        <ResultsOverview />
      </div>
      <div className="mt-14 lg:mt-20">
        <Stories />
      </div>
    </div>
  );
}
