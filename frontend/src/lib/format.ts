function resolveLocale(lang?: string) {
  const code = (lang || 'es').split('-')[0];
  return code === 'en' ? 'en-US' : 'es-BO';
}

export function formatNumber(value: number, lang?: string): string {
  return new Intl.NumberFormat(resolveLocale(lang), { useGrouping: 'always' }).format(value);
}

export function formatPercent(value: number, lang?: string): string {
  return `${new Intl.NumberFormat(resolveLocale(lang), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)}%`;
}

export function formatCurrency(value: number, lang?: string): string {
  return new Intl.NumberFormat(resolveLocale(lang), {
    style: 'currency',
    currency: 'BOB',
  }).format(value);
}

export function speciesShare(part: number, total: number, lang?: string): string {
  if (total === 0) return formatPercent(0, lang);
  return formatPercent((part / total) * 100, lang);
}

/**
 * Mes completo a partir del año y del mes calendario (1–12).
 * Usa componentes locales, no un ISO `YYYY-MM-DD`, para que octubre no pase a septiembre.
 */
export function nombreMes(year: number, month: number, lang?: string): string {
  const locale = resolveLocale(lang);
  const raw = new Intl.DateTimeFormat(locale, { month: 'long' }).format(
    new Date(year, month - 1, 1),
  );
  return raw.charAt(0).toLocaleUpperCase(locale) + raw.slice(1);
}

function nombresDeMeses(year: number, months: number[], lang?: string): string[] {
  return months.map((month) => nombreMes(year, month, lang));
}

export function formatCampaignLabel(year: number, months: number[], lang?: string): string {
  const names = nombresDeMeses(year, months, lang);
  if (names.length === 1) return `${names[0]} ${year}`;
  return `${names[0]} – ${names[names.length - 1]} ${year}`;
}

/** Mes completo, sin el año. La lista ya está filtrada por el año elegido. */
export function formatCampaignMonth(year: number, months: number[], lang?: string): string {
  const names = nombresDeMeses(year, months, lang);
  if (names.length <= 1) return names[0] ?? '';
  return `${names[0]} – ${names[names.length - 1]}`;
}

/**
 * Día, mes y año de una fecha `YYYY-MM-DD`.
 * Lee los números del texto: no parsea el ISO como fecha local, para no correr el día.
 */
export function formatCampaignFecha(
  fecha: string | null,
  year: number,
  months: number[],
  lang?: string,
): string {
  const partes = fecha ? /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha) : null;
  if (!partes) return formatCampaignLabel(year, months, lang);
  const anio = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  const locale = resolveLocale(lang);
  const texto = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(anio, mes - 1, dia)));
  const nombre = nombreMes(anio, mes, lang);
  const minuscula = nombre.charAt(0).toLocaleLowerCase(locale) + nombre.slice(1);
  return texto.replace(minuscula, nombre);
}

/** Fecha `YYYY-MM-DD` (sin hora) en formato largo; se fija UTC para no correr un día. */
export function formatStoryDate(isoDate: string, lang?: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(resolveLocale(lang), {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(date);
}
