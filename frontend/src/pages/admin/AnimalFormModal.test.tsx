import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AnimalFormModal } from '@/pages/admin/AnimalFormModal';
import { textosAdmin } from '@/content/textos-admin';
import type { Animal } from '@/types/admin';

const textos = textosAdmin.registrarAnimal;

const animal: Animal = {
  id: 'a1',
  nombre: 'Luna',
  especie: 'gato',
  sexo: 'hembra',
  edad: null,
  fechaIngreso: '2026-01-15',
  fotoIngreso: null,
  adoptadoPor: 'Ana Pérez',
  direccionAdoptante: 'Calle 1',
  telefonoAdoptante: '71234567',
  fotoAdopcion: null,
  fechaAdopcion: '2026-02-01',
};

function montar(actual: Animal | null = null) {
  return render(
    <AnimalFormModal
      animal={actual}
      onCerrar={() => undefined}
      onGuardado={() => undefined}
      onEliminado={() => undefined}
    />,
  );
}

function respuestaAnimal(telefono: string | null) {
  return new Response(
    JSON.stringify({
      id: 'a1',
      nombre: 'Luna',
      especie: 'gato',
      sexo: 'hembra',
      edad: null,
      edadUnidad: null,
      fechaIngreso: '2026-01-15',
      adoptado: true,
      nombreAdoptante: 'Ana Pérez',
      direccionAdoptante: 'Calle 1',
      telefonoAdoptante: telefono,
      fechaAdopcion: '2026-02-01',
      tieneFotoAnimal: false,
      tieneFotoEntrega: false,
    }),
    { status: 201, headers: { 'Content-Type': 'application/json' } },
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('teléfono del adoptante en el formulario', () => {
  it('muestra el campo con el mismo estilo de entrada y lo oculta al desactivar la adopción', () => {
    montar();

    const campo = screen.getByLabelText(textos.telefono) as HTMLInputElement;
    expect(campo.type).toBe('tel');
    expect(campo.inputMode).toBe('tel');
    expect(campo.autocomplete).toBe('off');
    expect(campo.maxLength).toBe(20);
    expect(campo.placeholder).toBe(textos.telefonoPlaceholder);

    fireEvent.click(screen.getByRole('switch', { name: /¿Ya fue adoptado\?/ }));
    expect(screen.queryByLabelText(textos.telefono)).toBeNull();
    expect(screen.queryByLabelText(textos.direccion)).toBeNull();
  });

  it('precarga el teléfono al editar', () => {
    montar(animal);
    expect((screen.getByLabelText(textos.telefono) as HTMLInputElement).value).toBe('71234567');
  });

  it('muestra el error si el formato es inválido y no lo envía', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    montar();

    fireEvent.change(screen.getByLabelText(textos.nombre), { target: { value: 'Luna' } });
    fireEvent.change(screen.getByLabelText(textos.telefono), { target: { value: '12345' } });
    fireEvent.click(screen.getByRole('button', { name: textos.guardar }));

    expect(screen.getByText(textos.telefonoError)).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('envía null si el teléfono queda vacío', async () => {
    const fetchMock = vi.fn(async () => respuestaAnimal(null));
    vi.stubGlobal('fetch', fetchMock);
    montar();

    fireEvent.change(screen.getByLabelText(textos.nombre), { target: { value: 'Luna' } });
    fireEvent.change(screen.getByLabelText(textos.adoptadoPor), { target: { value: 'Ana Pérez' } });
    fireEvent.click(screen.getByRole('button', { name: textos.guardar }));

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(init.body))).toMatchObject({ telefonoAdoptante: null });
  });

  it('muestra junto al campo el 400 del backend', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ message: textos.telefonoError }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          }),
      ),
    );
    montar();

    fireEvent.change(screen.getByLabelText(textos.nombre), { target: { value: 'Luna' } });
    fireEvent.change(screen.getByLabelText(textos.adoptadoPor), { target: { value: 'Ana Pérez' } });
    fireEvent.change(screen.getByLabelText(textos.telefono), { target: { value: '71234567' } });
    fireEvent.click(screen.getByRole('button', { name: textos.guardar }));

    expect(await screen.findByText(textos.telefonoError)).toBeTruthy();
    expect(screen.queryByText(textosAdmin.supuestos.error)).toBeNull();
  });
});
