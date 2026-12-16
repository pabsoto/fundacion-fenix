import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { CampanaFormModal } from '@/pages/admin/CampanaFormModal';
import { validarCampana, type CampanaFormulario } from '@/schemas/campana';

// DEMO: el formulario se prueba con los servicios simulados.
vi.mock('@/lib/demo', () => ({ DEMO_SHOWCASE: true }));

afterEach(() => {
  cleanup();
});

const base: CampanaFormulario = {
  titulo: 'Jornada nueva',
  lugar: '',
  fecha: '',
  descripcion: '',
  tituloEn: '',
  descripcionEn: '',
  publicada: false,
  perrosMachos: '',
  perrosHembras: '',
  gatosMachos: '',
  gatosHembras: '',
  fotos: [],
};

describe('validarCampana y el estado', () => {
  it('permite un borrador sin lugar ni fecha', () => {
    const resultado = validarCampana(base);

    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.datos).toMatchObject({ estado: 'borrador', lugar: null, fecha: null });
    }
  });

  it('exige lugar y fecha para publicar', () => {
    const resultado = validarCampana({ ...base, publicada: true });

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.errores.lugar).toBeTruthy();
      expect(resultado.errores.fecha).toBeTruthy();
    }
  });
});

describe('CampanaFormModal', () => {
  it('publica por defecto y al apagar el interruptor la fecha pasa a ser opcional', () => {
    render(<CampanaFormModal campana={null} onCerrar={() => undefined} onGuardada={() => undefined} />);

    const interruptor = screen.getByRole('switch', { name: /Publicada en el sitio/ });
    expect(interruptor.getAttribute('aria-checked')).toBe('true');
    expect(screen.getByLabelText('Fecha *')).toBeTruthy();

    fireEvent.click(interruptor);

    expect(interruptor.getAttribute('aria-checked')).toBe('false');
    expect(screen.getByLabelText('Fecha (opcional)')).toBeTruthy();
  });

  it('en un contador solo deja dígitos, así que un negativo no entra', () => {
    render(<CampanaFormModal campana={null} onCerrar={() => undefined} onGuardada={() => undefined} />);

    const campo = screen.getByLabelText('Perros machos *');
    expect(campo.getAttribute('type')).toBe('text');
    expect(campo.getAttribute('inputmode')).toBe('numeric');

    fireEvent.change(campo, { target: { value: '-25' } });

    expect((campo as HTMLInputElement).value).toBe('25');
  });

  it('acepta una foto soltada sobre agregar fotos', () => {
    render(<CampanaFormModal campana={null} onCerrar={() => undefined} onGuardada={() => undefined} />);

    const zona = screen.getByText(/Agregar fotos/).parentElement;
    const archivo = new File(['foto'], 'jornada.jpg', { type: '' });
    fireEvent.drop(zona as HTMLElement, {
      dataTransfer: {
        files: [archivo],
        types: ['Files'],
      },
    });

    expect(screen.getByAltText('jornada.jpg')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Ampliar foto 1 de 1' }));
    const visor = document.querySelector('.galeria-visor');
    fireEvent.click(within(visor as HTMLElement).getByRole('button', { name: 'Quitar foto' }));

    expect(screen.queryByAltText('jornada.jpg')).toBeNull();
    expect(document.querySelector('.galeria-visor')).toBeNull();
  });

  it('abre el texto en inglés y muestra título y descripción', () => {
    render(<CampanaFormModal campana={null} onCerrar={() => undefined} onGuardada={() => undefined} />);

    expect(screen.queryByLabelText('Título en inglés (opcional)')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Texto en inglés/ }));

    expect(screen.getByLabelText('Título en inglés (opcional)')).toBeTruthy();
    expect(screen.getByLabelText('Descripción en inglés (opcional)')).toBeTruthy();
  });
});
