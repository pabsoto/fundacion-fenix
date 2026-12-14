import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export type OpcionFiltro = {
  valor: string;
  etiqueta: string;
  /** Se ve en gris y sigue pudiendo elegirse. */
  atenuada?: boolean;
};

type ItemFiltro = {
  valor: string | null;
  etiqueta: string;
  atenuada?: boolean;
};

type SelectFiltroProps = {
  id: string;
  etiqueta: string;
  valor: string | null;
  textoValor: string | null;
  todosEtiqueta: string;
  opciones: OpcionFiltro[];
  disposicion: 'lista' | 'cuadricula';
  onCambio: (valor: string | null) => void;
  /** Chip más alto de Campañas móvil. El menú es el mismo del escritorio. */
  movil?: boolean;
};

function mover(indice: number, tecla: string, total: number, columnas: number | null): number {
  const ultimo = total - 1;
  if (tecla === 'Home') return 0;
  if (tecla === 'End') return ultimo;
  if (columnas === null) {
    if (tecla === 'ArrowUp' || tecla === 'ArrowLeft') return Math.max(0, indice - 1);
    if (tecla === 'ArrowDown' || tecla === 'ArrowRight') return Math.min(ultimo, indice + 1);
    return indice;
  }
  if (tecla === 'ArrowLeft') return Math.max(0, indice - 1);
  if (tecla === 'ArrowRight') return Math.min(ultimo, indice + 1);
  if (tecla === 'ArrowUp') {
    if (indice <= columnas) return 0;
    return indice - columnas;
  }
  if (tecla === 'ArrowDown') {
    if (indice === 0) return Math.min(1, ultimo);
    const destino = indice + columnas;
    return destino <= ultimo ? destino : indice;
  }
  return indice;
}

export function SelectFiltro({
  id,
  etiqueta,
  valor,
  textoValor,
  todosEtiqueta,
  opciones,
  disposicion,
  onCambio,
  movil = false,
}: SelectFiltroProps) {
  const reactId = useId();
  const raiz = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [anclaCalculada, setAncla] = useState<{ top: number; left: number; width: number } | null>(
    null,
  );
  // Fuera del modo móvil abierto no hay ancla: se deriva en el render, sin efecto.
  const ancla = abierto && movil ? anclaCalculada : null;
  const [activo, setActivo] = useState(0);
  const [cierre, setCierre] = useState<'foco' | 'silencio' | null>(null);
  const listaId = `${id}-lista`;
  const items: ItemFiltro[] = [
    { valor: null, etiqueta: todosEtiqueta },
    ...opciones.map((opcion) => ({
      valor: opcion.valor,
      etiqueta: opcion.etiqueta,
      atenuada: opcion.atenuada,
    })),
  ];
  const seleccionado = Math.max(
    0,
    items.findIndex((item) => item.valor === valor),
  );
  const conValor = valor !== null && textoValor !== null;
  const textoChip = conValor ? `${etiqueta}: ${textoValor}` : etiqueta;
  const columnas = disposicion === 'cuadricula' ? 3 : null;

  function abrir() {
    setActivo(seleccionado);
    setAbierto(true);
  }

  function cerrar(devolverFoco: boolean) {
    setCierre(devolverFoco ? 'foco' : 'silencio');
    setAbierto(false);
  }

  function elegir(indice: number) {
    const item = items[indice];
    if (!item) return;
    onCambio(item.valor);
    cerrar(true);
  }

  useEffect(() => {
    if (abierto || cierre !== 'foco') return;
    document.getElementById(id)?.focus();
  }, [abierto, cierre, id]);

  useEffect(() => {
    if (!abierto) return;
    function cerrarSiAfuera(event: MouseEvent) {
      const nodo = event.target as Node;
      if (raiz.current?.contains(nodo) || menuRef.current?.contains(nodo)) return;
      const control =
        event.target instanceof HTMLElement &&
        event.target.closest('button, a, input, select, textarea');
      setCierre(control ? 'silencio' : 'foco');
      setAbierto(false);
    }
    document.addEventListener('mousedown', cerrarSiAfuera);
    return () => document.removeEventListener('mousedown', cerrarSiAfuera);
  }, [abierto]);

  useLayoutEffect(() => {
    if (!abierto || !movil) {
      return;
    }
    function colocar() {
      const menu = menuRef.current;
      const boton = document.getElementById(id);
      if (!menu || !boton) return;

      function medida(variable: string, respaldo: number): number {
        const valor = Number.parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue(variable),
        );
        return Number.isFinite(valor) ? valor : respaldo;
      }

      const margen = medida('--spacing-pagina-admin-movil', 16);
      const anchoNatural = medida(
        disposicion === 'cuadricula' ? '--size-menu-mes' : '--size-menu-anio',
        disposicion === 'cuadricula' ? 288 : 176,
      );
      const ancho = Math.min(anchoNatural, window.innerWidth - margen * 2);
      const rect = boton.getBoundingClientRect();
      let left = rect.left;
      if (left + ancho > window.innerWidth - margen) left = window.innerWidth - margen - ancho;
      if (left < margen) left = margen;
      const alto = menu.offsetHeight;
      let top = rect.bottom + 8;
      if (top + alto > window.innerHeight - margen && rect.top - alto - 8 >= margen) {
        top = rect.top - alto - 8;
      }
      setAncla((actual) =>
        actual && actual.top === top && actual.left === left && actual.width === ancho
          ? actual
          : { top, left, width: ancho },
      );
    }

    colocar();
    window.addEventListener('resize', colocar);
    window.addEventListener('scroll', colocar, true);
    return () => {
      window.removeEventListener('resize', colocar);
      window.removeEventListener('scroll', colocar, true);
    };
  }, [abierto, movil, disposicion, id, ancla?.width]);

  function alTeclado(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (!abierto) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        abrir();
      }
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      cerrar(true);
      return;
    }
    if (event.key === 'Tab') {
      setAbierto(false);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      elegir(activo);
      return;
    }
    if (
      event.key === 'ArrowUp' ||
      event.key === 'ArrowDown' ||
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowRight' ||
      event.key === 'Home' ||
      event.key === 'End'
    ) {
      event.preventDefault();
      setActivo((indice) => mover(indice, event.key, items.length, columnas));
    }
  }

  function opcion(item: ItemFiltro, indice: number) {
    const elegida = item.valor === valor;
    const resaltada = abierto && indice === activo && !elegida;
    return (
      <div
        key={`${item.valor ?? 'todos'}-${indice}`}
        id={`${reactId}-opcion-${indice}`}
        role="option"
        aria-selected={elegida}
        onMouseDown={(event) => event.preventDefault()}
        onMouseEnter={() => setActivo(indice)}
        onClick={() => elegir(indice)}
        className={cn(
          'flex h-(--size-opcion-admin) cursor-pointer items-center rounded-opcion-admin px-3 t-chip',
          disposicion === 'lista' || indice === 0 ? 'justify-between' : 'justify-center px-1',
          elegida ? 'bg-negro text-blanco' : 'text-negro',
          resaltada && 'bg-crema-tono',
          item.atenuada && !elegida && 'text-placeholder',
        )}
      >
        <span>{item.etiqueta}</span>
        {elegida && (disposicion === 'lista' || indice === 0) ? (
          <Check className="size-4 shrink-0" aria-hidden="true" />
        ) : null}
      </div>
    );
  }

  const resto = items.slice(1);

  const menu = abierto ? (
    <div
      ref={menuRef}
      id={listaId}
      role="listbox"
      aria-label={etiqueta}
      style={
        movil
          ? {
              position: 'fixed',
              top: ancla?.top ?? 0,
              left: ancla?.left ?? 0,
              width: ancla?.width,
              visibility: ancla ? 'visible' : 'hidden',
              zIndex: 50,
            }
          : undefined
      }
      className={cn(
        'flex flex-col rounded-card border border-linea bg-blanco p-2 shadow-desplegable-admin',
        movil ? 'max-w-[calc(100vw-2*var(--spacing-pagina-admin-movil))]' : 'absolute top-full left-0 z-20 mt-2',
        disposicion === 'cuadricula' ? 'w-(--size-menu-mes) gap-1' : 'w-(--size-menu-anio) gap-0.5',
        movil && ancla && 'w-auto',
      )}
    >
      {disposicion === 'lista'
        ? items.map((item, indice) => opcion(item, indice))
        : (
          <>
            {items[0] ? opcion(items[0], 0) : null}
            <div className="grid grid-cols-3 gap-1">
              {resto.map((item, indice) => opcion(item, indice + 1))}
            </div>
          </>
        )}
    </div>
  ) : null;

  return (
    <div ref={raiz} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={listaId}
        aria-activedescendant={abierto ? `${reactId}-opcion-${activo}` : undefined}
        onClick={() => (abierto ? cerrar(false) : abrir())}
        onKeyDown={alTeclado}
        className={cn(
          'inline-flex cursor-pointer items-center gap-1.5 rounded-pill t-chip',
          movil ? 'min-h-11 px-4 py-3' : 'px-chip-admin py-chip-admin-y',
          conValor ? 'bg-negro text-crema' : 'border border-linea bg-transparent text-negro',
        )}
      >
        {textoChip}
        <ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
      </button>
      {movil && menu ? createPortal(menu, document.body) : menu}
    </div>
  );
}
