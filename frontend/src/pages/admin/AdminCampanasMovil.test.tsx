import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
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
        onReabrir={() => undefined}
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

  it('muestra flechas cuando las fotos no caben en la tira', () => {
    const ancho = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(200)
    const total = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(800)
    const datos = pagina()
    datos.items[0] = {
      ...datos.items[0],
      fotos: ['/a.jpg', '/b.jpg', '/c.jpg', '/d.jpg', '/e.jpg', '/f.jpg'],
    }

    try {
      render(
        <AdminCampanasMovil
          datos={datos}
          periodo={{ anio: null, mes: null }}
          onPeriodo={() => undefined}
          onCrear={() => undefined}
          onEditar={() => undefined}
          onReabrir={() => undefined}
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

      expect(screen.queryByRole('button', { name: 'Ver fotos anteriores' })).toBeNull()
      const pista = document.querySelector('.tira-fotos-campana') as HTMLDivElement
      const desplazar = vi.fn()
      pista.scrollBy = desplazar
      fireEvent.click(screen.getByRole('button', { name: 'Ver más fotos' }))
      expect(desplazar).toHaveBeenCalled()
    } finally {
      ancho.mockRestore()
      total.mockRestore()
    }
  })

  it('ofrece reabrir una jornada cerrada', () => {
    const datos = pagina()
    datos.items[0] = { ...datos.items[0], estado: 'cerrada', editable: false }
    const reabrir = vi.fn()

    render(
      <AdminCampanasMovil
        datos={datos}
        periodo={{ anio: null, mes: null }}
        onPeriodo={() => undefined}
        onCrear={() => undefined}
        onEditar={() => undefined}
        onReabrir={reabrir}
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

    expect(screen.getByText('Esta jornada está cerrada y no se puede editar.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Reabrir campaña' }))
    expect(reabrir).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1', estado: 'cerrada' }))
  })

  it('deja abiertas varias jornadas a la vez', () => {
    const datos = pagina()
    const segunda: (typeof datos.items)[number] = {
      ...datos.items[0],
      id: 'c2',
      titulo: 'Jornada Norte',
    }
    datos.items = [datos.items[0], segunda]
    const seleccionar = vi.fn()

    render(
      <AdminCampanasMovil
        datos={datos}
        periodo={{ anio: null, mes: null }}
        onPeriodo={() => undefined}
        onCrear={() => undefined}
        onEditar={() => undefined}
        onReabrir={() => undefined}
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
        onSeleccionar={seleccionar}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /Jornada Norte/ }))

    expect(screen.getAllByRole('button', { name: 'Editar jornada' })).toHaveLength(2)
    expect(seleccionar).toHaveBeenCalledWith('c2')
  })
})