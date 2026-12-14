import { textosAdmin } from '@/content/textos-admin'

export function etiquetaDeAmpliacion(indice: number, total: number): string {
  return textosAdmin.supuestos.ampliarFoto(indice + 1, total)
}
