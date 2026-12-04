import { useEffect, useState } from 'react';

/** Por debajo del breakpoint tablet (48rem / 768 px). Cabecera, barra inferior y el resto del panel. */
const CONSULTA_MOVIL = '(width < 48rem)';

/** Por debajo del escritorio (80rem / 1280 px). Solo Secciones apila aquí sus tres columnas. */
const CONSULTA_ANTES_DE_ESCRITORIO = '(width < 80rem)';

function coincide(consulta: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(consulta).matches;
}

function useConsulta(consulta: string): boolean {
  const [activa, setActiva] = useState(() => coincide(consulta));

  useEffect(() => {
    const media = window.matchMedia(consulta);
    const aplicar = () => setActiva(media.matches);
    aplicar();
    media.addEventListener('change', aplicar);
    return () => media.removeEventListener('change', aplicar);
  }, [consulta]);

  return activa;
}

export function useVistaMovil(): boolean {
  return useConsulta(CONSULTA_MOVIL);
}

export function useVistaAntesDeEscritorio(): boolean {
  return useConsulta(CONSULTA_ANTES_DE_ESCRITORIO);
}
