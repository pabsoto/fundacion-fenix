import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import { PanelDetalle } from '@/components/admin/ui/PanelDetalle'

afterEach(() => {
  cleanup()
  document.body.style.overflow = ''
  document.body.style.paddingRight = ''
  void i18n.changeLanguage('es')
})

describe('PanelDetalle', () => {
  it('abre el visor en la foto elegida y deja pasar a la otra', async () => {
    await i18n.changeLanguage('es')
    render(
      <PanelDetalle
        titulo="Robin"
        subtitulo="Perro · 12 años"
        fotos={[
          { src: '/ingreso.jpg', etiqueta: 'Al ingresar' },
          { src: '/adopcion.jpg', etiqueta: 'En su adopción' },
        ]}
        filas={[]}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Ampliar foto 2 de 2' }))
    const dialogo = screen.getByRole('dialog')
    expect(dialogo.className).toContain('galeria-visor')
    expect(within(dialogo).getByText('2 de 2')).toBeTruthy()
    expect(within(dialogo).getByRole('img', { name: 'En su adopción' })).toBeTruthy()

    fireEvent.click(within(dialogo).getByRole('button', { name: 'Foto anterior' }))
    expect(within(dialogo).getByText('1 de 2')).toBeTruthy()
  })

  it('un recuadro sin foto no se puede ampliar', () => {
    render(
      <PanelDetalle
        titulo="Coco"
        subtitulo="Perro"
        fotos={[{ src: null, etiqueta: 'Al ingresar' }]}
        filas={[]}
      />,
    )

    expect(screen.getByText('Al ingresar')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Ampliar foto/ })).toBeNull()
  })
})