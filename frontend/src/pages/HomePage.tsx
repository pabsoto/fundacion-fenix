import { Hero } from '@/sections/Hero';
import { StatsStrip } from '@/sections/StatsStrip';
import { About } from '@/sections/About';
import { Pillars } from '@/sections/Pillars';
import { Program } from '@/sections/Program';
import { Financing } from '@/sections/Financing';
import { Campaigns } from '@/sections/campaigns/Campaigns';
import { Results } from '@/sections/results/Results';
import { Collaborate } from '@/sections/Collaborate';
import { Donate } from '@/sections/Donate';
import { FacebookFeed } from '@/sections/FacebookFeed';
import { DonarDoodles, LoQueHacemosDoodles, ResultadosDoodles } from '@/components/ui/DoodleIcon';
import { SectionBand } from '@/components/ui/SectionBand';
import { ContactFooter } from '@/components/layout/ContactFooter';
import { SECTION_IDS } from '@/lib/constants';
import { useInstitutionalContent } from '@/hooks/useInstitutionalContent';
import { useTranslation } from 'react-i18next';

export function HomePage() {
  const { t } = useTranslation();
  const institutional = useInstitutionalContent();
  const contentUnavailable =
    institutional.isError || (!institutional.isPending && institutional.data?.length === 0);

  return (
    <>
      <Hero />
      {institutional.isPending && (
        <p className="sr-only" role="status">{t('content.loading')}</p>
      )}
      {contentUnavailable && (
        <div className="bg-crema px-6 pb-8 text-center">
          <p className="t-body text-negro" role="status">{t('content.unavailable')}</p>
        </div>
      )}
      <StatsStrip />

      <SectionBand
        id={SECTION_IDS.about}
        tone="crema"
        contentClassName="pt-6 pb-14 lg:pt-8 lg:pb-24"
      >
        <About />
      </SectionBand>

      <SectionBand id={SECTION_IDS.pillars} tone="tono" doodles={<LoQueHacemosDoodles />}>
        <Pillars />
      </SectionBand>

      <SectionBand id={SECTION_IDS.program} tone="crema">
        <div className="flex flex-col gap-16 lg:gap-24">
          <Program />
          <Financing />
          <Campaigns />
        </div>
      </SectionBand>

      <SectionBand id={SECTION_IDS.results} tone="tono" doodles={<ResultadosDoodles />}>
        <Results />
      </SectionBand>

      <SectionBand id={SECTION_IDS.collaborate} tone="crema">
        <Collaborate />
      </SectionBand>

      <SectionBand id={SECTION_IDS.donate} tone="tono" doodles={<DonarDoodles />}>
        <Donate />
      </SectionBand>

      <div id={SECTION_IDS.contact}>
        <SectionBand tone="crema">
          <FacebookFeed />
        </SectionBand>
        <ContactFooter />
      </div>
    </>
  );
}
