import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import { AdminCampanasMovil } from '@/pages/admin/AdminCampanasMovil'
import type { CampanaConTotales, PaginaCampanas } from '@/types/admin'

const ceros = { perrosMachos: 1, perrosHembras: 0, gatosMachos: 0, gatosHembras: 0 }
const totales = { perros: 1, gatos: 0, machos: 1, hembras: 0, total: 1 }

function pagina(): PaginaCampanas {
  const campana: CampanaConTotales = {
    id: 'c1',
    titulo: 'Jornada Centro',
    lugar: 'Centro',
    fecha: '2026-03-08',
    descripcion: null,
    fotos: ['/a.jpg', '/b.jpg'],
    fotoIds: ['1', '2'],
    estado: 'publicada',
    editable: true,
    totales,
    ...ceros,
  }
  return {
    items: [campana],
    total: 1,
    pagina: 1,
    limite: 10,
    totalPaginas: 1,
    contadores: ceros,
    totales,
    anios: [2026],
    meses: [3],
  }
}

afterEach(() => {
  cleanup()
  document.body.style.overflow = ''
  void i18n.changeLanguage('es')
})

describe('AdminCampanasMovil', () => {
  it('abre la foto elegida y pasa a la siguiente', async () => {
    await i18n.changeLanguage('es')
    render(
      <AdminCampanasMovil
        datos={pagina()}
        periodo={{ anio: null, mes: null }}
        onPeriodo={() => undefined}
        onCrear={() => undefined}
        onEditar={() => undefined}
        onCargarMas={() => undefined}
        cargandoMas={false}
        onExport={() => undefined}
        exportarDeshabilitado={false}
        busqueda=""
        onBusqueda={() => undefined}
        consulta=""
        onLimpiarBusqueda={() => undefined}
        onLimpiarFiltros={() => undefined}
        seleccionId="c1"
        onSeleccionar={() => undefined}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Ampliar foto 2 de 2' }))
    const dialogo = screen.getByRole('dialog')
    expect(dialogo.className).toContain('galeria-visor')
    expect(within(dialogo).getByText('2 de 2')).toBeTruthy()
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Foto anterior' }))
    expect(within(dialogo).getByText('1 de 2')).toBeTruthy()
  })
})