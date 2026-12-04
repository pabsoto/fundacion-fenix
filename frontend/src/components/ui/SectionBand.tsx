import { cn } from '@/lib/cn';
import { PawDoodle } from './icons';

interface SectionBandProps {
  id?: string;
  tone: 'crema' | 'tono';
  decor?: boolean;
  /** Decoración propia, detrás del contenido. Reemplaza las dos huellitas de `decor`. */
  doodles?: React.ReactNode;
  contentClassName?: string;
  children: React.ReactNode;
  className?: string;
}

export function SectionBand({
  id,
  tone,
  decor = false,
  doodles,
  contentClassName,
  children,
  className,
}: SectionBandProps) {
  const bgClass = tone === 'crema' ? 'bg-crema' : 'bg-crema-tono';

  return (
    <section
      id={id}
      className={cn(
        'relative w-full',
        doodles ? 'overflow-hidden' : 'overflow-x-clip',
        bgClass,
        className,
      )}
    >
      {doodles}
      {!doodles && decor && (
        <>
          <PawDoodle className="pointer-events-none absolute top-6 right-2 size-[150px] rotate-[18deg] text-negro md:top-8 md:right-6 md:size-[190px]" />
          <PawDoodle className="pointer-events-none absolute bottom-4 left-0 size-[140px] -rotate-[18deg] text-negro md:bottom-6 md:left-4 md:size-[190px]" />
        </>
      )}
      <div className={cn('relative z-10 mx-auto w-full max-w-[1264px] px-4 py-14 lg:px-8 lg:py-24', contentClassName)}>
        {children}
      </div>
    </section>
  );
}
