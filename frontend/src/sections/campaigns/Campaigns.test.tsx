import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import i18n from '@/i18n';
import { campaignsMock } from '@/data/campaigns.mock';
import type { Campaign } from '@/types';
import { Campaigns } from './Campaigns';

const { campaignsState } = vi.hoisted(() => ({
  campaignsState: { current: [] as Campaign[] },
}));

vi.mock('@/hooks/useCampaigns', () => ({
  useCampaigns: () => ({ data: campaignsState.current, isPending: false, isError: false }),
}));

vi.mock('@/lib/demo', () => ({ DEMO_SHOWCASE: true }));

function jornada(
  parcial: Pick<Campaign, 'id' | 'place' | 'year' | 'months' | 'fecha'> & Partial<Campaign>,
): Campaign {
  return {
    city: undefined,
    total: 10,
    dogs: 6,
    cats: 4,
    males: 5,
    females: 5,
    photos: [],
    ...parcial,
  };
}

afterEach(() => {
  cleanup();
  void i18n.changeLanguage('es');
});

describe('Campaigns en modo demostración', () => {
  it('cambia de año y permite abrir el detalle de cada campaña', async () => {
    campaignsState.current = campaignsMock;
    await i18n.changeLanguage('es');
    render(<Campaigns />);

    expect(screen.getByText('Datos de demostración')).toBeTruthy();
    expect(screen.queryByText('Jornadas realizadas')).toBeNull();
    expect(screen.queryByText(/esterilizaciones acumuladas/i)).toBeNull();
    expect(screen.getByRole('heading', { name: 'Villa Adela, El Alto' })).toBeTruthy();
    expect(screen.getByText('1 de Marzo de 2025')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Año: 2025' }));
    fireEvent.click(screen.getByRole('option', { name: '2024' }));
    expect(screen.getByRole('heading', { name: 'Distrito 4, El Alto' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Distrito 4, El Alto/ }));
    fireEvent.click(screen.getByRole('option', { name: /Obrajes, La Paz/ }));
    expect(screen.getByRole('heading', { name: 'Obrajes, La Paz' })).toBeTruthy();
    expect(screen.getByText('91')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Obrajes, La Paz/ }));
    expect(screen.getByRole('listbox', { name: 'Lista de jornadas' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('listbox', { name: 'Lista de jornadas' })).toBeNull();
  });

  it('ordena por fecha, elige la más reciente aunque su año no sea el calendario y deja al final la que no tiene fecha', async () => {
    const anio = new Date().getFullYear();
    campaignsState.current = [
      jornada({
        id: 'sin-fecha',
        place: 'Sin fecha',
        year: anio,
        months: [2],
        fecha: null,
      }),
      jornada({
        id: 'enero',
        place: 'Enero',
        year: anio - 1,
        months: [1],
        fecha: `${anio - 1}-01-01`,
      }),
      jornada({
        id: 'marzo',
        place: 'Marzo',
        year: anio - 1,
        months: [3],
        fecha: `${anio - 1}-03-01`,
      }),
    ];
    await i18n.changeLanguage('es');
    render(<Campaigns />);

    expect(screen.getByRole('button', { name: `Año: ${anio - 1}` })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Marzo/ }));
    const opciones = screen.getAllByRole('option');
    expect(opciones.map((opcion) => opcion.textContent ?? '')).toEqual([
      expect.stringContaining('Marzo'),
      expect.stringContaining('Enero'),
    ]);
    expect(screen.getByRole('option', { name: /Marzo/, selected: true })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Marzo' })).toBeTruthy();
    expect(screen.queryByRole('option', { name: /Sin fecha/ })).toBeNull();
  });

  it('al cambiar de año selecciona la primera de ese año y no una jornada sin fecha', async () => {
    const anio = new Date().getFullYear();
    campaignsState.current = [
      jornada({
        id: 'sin-fecha',
        place: 'Sin fecha',
        year: anio,
        months: [6],
        fecha: null,
      }),
      jornada({
        id: 'junio',
        place: 'Junio',
        year: anio,
        months: [6],
        fecha: `${anio}-06-01`,
      }),
      jornada({
        id: 'marzo',
        place: 'Marzo',
        year: anio - 1,
        months: [3],
        fecha: `${anio - 1}-03-01`,
      }),
    ];
    await i18n.changeLanguage('es');
    render(<Campaigns />);

    fireEvent.click(screen.getByRole('button', { name: /Junio/ }));
    expect(screen.getByRole('option', { name: /Junio/, selected: true })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });

    fireEvent.click(screen.getByRole('button', { name: `Año: ${anio}` }));
    fireEvent.click(screen.getByRole('option', { name: String(anio - 1) }));

    expect(screen.getByRole('heading', { name: 'Marzo' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: `Año: ${anio - 1}` }));
    fireEvent.click(screen.getByRole('option', { name: String(anio) }));

    fireEvent.click(screen.getByRole('button', { name: /Junio/ }));
    const opciones = screen.getAllByRole('option');
    expect(opciones.map((opcion) => opcion.textContent)).toEqual([
      expect.stringContaining('Junio'),
      expect.stringContaining('Sin fecha'),
    ]);
    expect(screen.getByRole('option', { name: /Junio/, selected: true })).toBeTruthy();
    expect(screen.getByRole('option', { name: /Sin fecha/ }).getAttribute('aria-selected')).toBe(
      'false',
    );
  });
});
