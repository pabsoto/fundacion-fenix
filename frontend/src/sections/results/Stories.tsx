import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { Carousel } from '@/components/ui/Carousel';
import { IconButton } from '@/components/ui/IconButton';
import { Photo } from '@/components/ui/Photo';
import { cn } from '@/lib/cn';
import { useCarousel } from '@/hooks/useCarousel';
import { useStories } from '@/hooks/useStories';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { DEMO_SHOWCASE } from '@/lib/demo';
import { formatStoryDate } from '@/lib/format';
import type { Story } from '@/types';

/** Alto fijo de cada tarjeta, con o sin texto largo. */
const ALTO_TARJETA = 'h-[33rem]';
/** Si hay carrusel, avanza solo. Entre 10 y 15 s: 12 s deja leer el recorte. */
const INTERVALO_CARRUSEL_MS = 12_000;

type TarjetaHistoriaProps = {
  story: Story;
  lang: 'es' | 'en';
  className?: string;
  /** Muestra la foto completa, sin recorte ni deformación. */
  encajarFoto?: boolean;
  /** Avisa a la sección cuando el panel de la historia se abre o se cierra. */
  onPanel?: (abierto: boolean) => void;
  /** Copia para el bucle del carrusel: no se anuncia otra vez. */
  clon?: boolean;
};

/** Tarjeta pública de una historia. La landing y la vista previa del panel usan la misma. */
export function TarjetaHistoria({
  story,
  lang,
  className,
  encajarFoto = false,
  onPanel,
  clon = false,
}: TarjetaHistoriaProps) {
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);
  const [fotoRota, setFotoRota] = useState(false);
  const [abierta, setAbierta] = useState(false);
  const hayFoto = Boolean(story.photo) && !fotoRota;

  function cambiarPanel(abierto: boolean) {
    setAbierta(abierto);
    onPanel?.(abierto);
  }

  return (
    <article
      aria-hidden={clon || undefined}
      className={cn(
        'flex min-w-0 flex-col overflow-hidden rounded-card border border-linea bg-blanco',
        ALTO_TARJETA,
        className,
      )}
    >
      <div className="flex min-h-0 flex-[3] items-center justify-center bg-crema-tono">
        {hayFoto ? (
          encajarFoto ? (
            <img
              src={story.photo}
              alt={story.animalName}
              width={story.photoWidth || undefined}
              height={story.photoHeight || undefined}
              loading="lazy"
              onError={() => setFotoRota(true)}
              className="max-h-full max-w-full object-contain"
            />
          ) : (
            <Photo
              src={story.photo}
              alt={story.animalName}
              radius="card"
              className="h-full w-full rounded-none object-cover"
            />
          )
        ) : (
          <span className="t-eyebrow text-negro">{t('stories.photo_placeholder')}</span>
        )}
      </div>

      <div className="flex min-h-0 flex-[2] flex-col gap-2 overflow-hidden p-6">
        <p className="t-small shrink-0 text-negro">
          {story.animalName} · <time dateTime={story.date}>{formatStoryDate(story.date, lang)}</time>
        </p>
        <h4 className="line-clamp-2 shrink-0 t-heading-card text-negro">{story.title[lang]}</h4>
        <p className="line-clamp-3 t-body text-negro">{story.text[lang]}</p>
        {story.author && (
          <p className="line-clamp-1 shrink-0 t-small text-negro">
            {t('stories.by_author', { author: story.author })}
          </p>
        )}
        <button
          type="button"
          className="mt-auto shrink-0 self-start text-left t-body-strong text-negro underline underline-offset-2"
          onClick={() => cambiarPanel(true)}
        >
          {t('stories.read_more')}
        </button>
      </div>

      {abierta && (
        <PanelHistoria story={story} lang={lang} hayFoto={hayFoto} onCerrar={() => cambiarPanel(false)} />
      )}
    </article>
  );
}

/** Con 3 historias o menos la sección es una cuadrícula; a partir de 4, carrusel. */
const LIMITE_CUADRICULA = 3;

export function Stories() {
  const { t, i18n } = useTranslation();
  const lang: 'es' | 'en' = i18n.language?.startsWith('en') ? 'en' : 'es';
  const { data: stories = [], isPending, isError } = useStories();
  const usarCarrusel = !isPending && !isError && stories.length > LIMITE_CUADRICULA;
  const opciones = useMemo(
    () => (usarCarrusel ? { loop: true, containScroll: false as const } : undefined),
    [usarCarrusel],
  );
  const { emblaRef, scrollPrev, scrollNext, scrollTo, canPrev, canNext } = useCarousel(opciones);
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [reinicio, setReinicio] = useState(0);
  const puedeSeguir = useRef(canNext);
  useEffect(() => {
    puedeSeguir.current = canNext;
  }, [canNext]);

  function siguiente() {
    if (puedeSeguir.current) scrollNext();
    else scrollTo(0);
    setReinicio((valor) => valor + 1);
  }

  function anterior() {
    scrollPrev();
    setReinicio((valor) => valor + 1);
  }

  useEffect(() => {
    if (!usarCarrusel || panelAbierto) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      if (puedeSeguir.current) scrollNext();
      else scrollTo(0);
    }, INTERVALO_CARRUSEL_MS);
    return () => window.clearInterval(id);
  }, [usarCarrusel, panelAbierto, reinicio, scrollNext, scrollTo]);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="text-center sm:text-left">
          {DEMO_SHOWCASE && <DemoBadge />}
          <p className="t-eyebrow mb-3 text-negro">{t('stories.eyebrow')}</p>
          <h3 className="t-heading-lg text-negro">{t('stories.title')}</h3>
        </div>
        {usarCarrusel && (
          <div className="flex justify-center gap-3 sm:justify-end">
            <IconButton
              type="button"
              aria-label={t('stories.prev')}
              onClick={anterior}
              disabled={!canPrev}
              className={cn(!canPrev && 'cursor-not-allowed opacity-40')}
            >
              <ArrowLeft className="h-5 w-5 text-negro" aria-hidden />
            </IconButton>
            <IconButton
              type="button"
              aria-label={t('stories.next')}
              onClick={siguiente}
              disabled={!canNext}
              className={cn(!canNext && 'cursor-not-allowed opacity-40')}
            >
              <ArrowRight className="h-5 w-5 text-negro" aria-hidden />
            </IconButton>
          </div>
        )}
      </div>

      {isPending || isError ? (
        <p className="t-body text-center text-negro" role="status">
          {isPending ? t('stories.loading') : t('stories.error')}
        </p>
      ) : stories.length === 0 ? (
        <p className="t-body text-center text-negro" role="status">
          {t('stories.empty')}
        </p>
      ) : usarCarrusel ? (
        <Carousel emblaRef={emblaRef} gapClassName="-ml-6">
          {[0, 1].flatMap((copia) =>
            stories.map((story) => (
              <div
                key={`${story.id}-${copia}`}
                className="min-w-0 flex-[0_0_100%] pl-6 sm:flex-[0_0_50%] lg:flex-[0_0_33.333%]"
              >
                <TarjetaHistoria
                  story={story}
                  lang={lang}
                  encajarFoto
                  clon={copia > 0}
                  onPanel={setPanelAbierto}
                />
              </div>
            )),
          )}
        </Carousel>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {stories.map((story) => (
            <TarjetaHistoria key={story.id} story={story} lang={lang} encajarFoto onPanel={setPanelAbierto} />
          ))}
        </div>
      )}
    </div>
  );
}

function PanelHistoria({
  story,
  lang,
  hayFoto,
  onCerrar,
}: {
  story: Story;
  lang: 'es' | 'en';
  hayFoto: boolean;
  onCerrar: () => void;
}) {
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);
  const tituloId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cerrarRef = useRef<HTMLButtonElement>(null);
  const onCerrarRef = useRef(onCerrar);

  useEffect(() => {
    onCerrarRef.current = onCerrar;
  });

  useEffect(() => {
    const cuerpo = document.body;
    const overflowPrevio = cuerpo.style.overflow;
    cuerpo.style.overflow = 'hidden';
    const previo = document.activeElement as HTMLElement | null;
    cerrarRef.current?.focus();

    const onKeyDown = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        onCerrarRef.current();
        return;
      }
      if (evento.key !== 'Tab' || !dialogRef.current) return;
      const items = dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled])');
      if (!items.length) return;
      const primero = items[0];
      const ultimo = items[items.length - 1];
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      cuerpo.style.overflow = overflowPrevio;
      document.removeEventListener('keydown', onKeyDown);
      previo?.focus();
    };
  }, []);

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={tituloId}
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      onClick={onCerrar}
    >
      <div className="absolute inset-0 bg-velo" />
      <div
        className="relative z-10 flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-panel bg-blanco shadow-lift"
        onClick={(evento) => evento.stopPropagation()}
      >
        <div className="flex items-center justify-end px-4 pt-4">
          <IconButton type="button" ref={cerrarRef} aria-label={t('stories.close')} onClick={onCerrar}>
            <X className="h-5 w-5 text-negro" aria-hidden />
          </IconButton>
        </div>
        <div className="overflow-y-auto px-6 pb-6">
          {hayFoto && story.photo && (
            <img
              src={story.photo}
              alt={story.animalName}
              className="mb-5 max-h-72 w-full rounded-card object-contain"
            />
          )}
          <p className="t-small text-negro">
            {story.animalName} · <time dateTime={story.date}>{formatStoryDate(story.date, lang)}</time>
          </p>
          <h4 id={tituloId} className="mt-2 t-heading-card text-negro">
            {story.title[lang]}
          </h4>
          <p className="mt-4 whitespace-pre-wrap t-body text-negro">{story.text[lang]}</p>
          {story.author && (
            <p className="mt-4 t-small text-negro">{t('stories.by_author', { author: story.author })}</p>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
