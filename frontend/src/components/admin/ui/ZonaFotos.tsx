import { useEffect, useId, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { textosAdmin } from '@/content/textos-admin';
import { useVistaMovil } from '@/hooks/useVistaMovil';
import { validarImagen } from '@/schemas/imagen';
import { Photo } from '@/components/ui/Photo';
import { FotosConVisor, type FotoAmpliable } from '@/components/admin/ui/FotoMarco';
import { etiquetaDeAmpliacion } from '@/components/admin/ui/etiquetaAmpliacion';
import { cn } from '@/lib/cn';

type Vista = { nombre: string; url: string };

export type FotoExistente = {
  clave: string;
  src: string | null;
  nombre: string;
};

type ZonaFotosProps = {
  id: string;
  texto: string;
  multiple?: boolean;
  archivos: File[];
  onArchivos: (archivos: File[]) => void;
  variante?: 'apilada' | 'mosaico' | 'qr';
  existentes?: FotoExistente[];
  onQuitarExistente?: (clave: string) => void;
  nota?: string;
  /** Si se indica, sustituye el tope de 5 MB. El mensaje lo pasa quien llama. */
  maximoBytes?: number;
  mensajeInvalido?: string;
  /** Área táctil de quitar y de cambiar imagen, solo en Donaciones móvil. */
  toque?: boolean;
};

function mismosArchivos(a: readonly File[], b: readonly File[]): boolean {
  return a.length === b.length && a.every((archivo, indice) => archivo === b[indice]);
}

function vistasDe(archivos: File[]): Vista[] {
  return archivos.map((archivo) => ({
    nombre: archivo.name,
    url: URL.createObjectURL(archivo),
  }));
}

function FilaQr({
  id,
  texto,
  nota,
  vista,
  existente,
  onQuitarVista,
  onQuitarExistente,
  toque = false,
}: {
  id: string;
  texto: string;
  nota?: string;
  vista?: Vista;
  existente?: FotoExistente;
  onQuitarVista: () => void;
  onQuitarExistente?: (clave: string) => void;
  toque?: boolean;
}) {
  const src = vista?.url ?? existente?.src ?? null;
  const nombre = vista?.nombre ?? existente?.nombre ?? '';
  const quitar = vista
    ? onQuitarVista
    : existente && onQuitarExistente
      ? () => onQuitarExistente(existente.clave)
      : null;

  return (
    <div className="flex items-center gap-4">
      <span className="relative size-qr-formulario shrink-0 overflow-hidden rounded-admin-control bg-crema-tono/60">
        {src ? (
          <Photo key={src} src={src} alt={nombre} radius="btn" className="size-full" />
        ) : null}
        {quitar ? <BotonQuitar onClick={quitar} /> : null}
      </span>
      <span className={toque ? 'flex min-w-0 flex-1 flex-col gap-1.5' : 'flex min-w-0 flex-col gap-1.5'}>
        <label
          htmlFor={id}
          className={
            toque
              ? 't-nav inline-flex min-h-(--size-toque-admin) w-fit cursor-pointer items-center text-negro underline'
              : 't-nav w-fit cursor-pointer text-negro underline'
          }
        >
          {texto}
        </label>
        {nota ? <p className="t-small text-texto-secundario">{nota}</p> : null}
      </span>
    </div>
  );
}

function FilaMosaico({
  id,
  texto,
  bordeSoltar,
  soltar,
  existentes,
  vistos,
  onQuitar,
  onQuitarExistente,
}: {
  id: string;
  texto: string;
  bordeSoltar: string;
  soltar: {
    onDragEnter: (evento: DragEvent) => void;
    onDragOver: (evento: DragEvent) => void;
    onDragLeave: (evento: DragEvent) => void;
    onDrop: (evento: DragEvent) => void;
  };
  existentes: FotoExistente[];
  vistos: Vista[];
  onQuitar: (indice: number) => void;
  onQuitarExistente?: (clave: string) => void;
}) {
  const pista = useRef<HTMLDivElement>(null);
  const [puedeIzquierda, setPuedeIzquierda] = useState(false);
  const [puedeDerecha, setPuedeDerecha] = useState(false);
  const movil = useVistaMovil();
  const textos = textosAdmin.nuevaCampana;

  function medir() {
    const nodo = pista.current;
    if (!nodo) return;
    setPuedeIzquierda(nodo.scrollLeft > 1);
    setPuedeDerecha(nodo.scrollLeft + nodo.clientWidth < nodo.scrollWidth - 1);
  }

  useEffect(() => {
    medir();
    const nodo = pista.current;
    if (!nodo || typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(medir);
    observador.observe(nodo);
    return () => observador.disconnect();
  }, [existentes.length, vistos.length]);

  function desplazar(direccion: -1 | 1) {
    const nodo = pista.current;
    if (!nodo) return;
    const foto = nodo.querySelector('[data-foto]');
    const paso = (foto?.getBoundingClientRect().width ?? 96) + 12;
    nodo.scrollBy({ left: direccion * paso, behavior: 'smooth' });
  }

  const ampliables: Array<
    FotoAmpliable & ({ tipo: 'existente'; clave: string } | { tipo: 'nueva'; indice: number })
  > = [
    ...existentes.flatMap((foto) =>
      foto.src ? [{ src: foto.src, alt: foto.nombre, tipo: 'existente' as const, clave: foto.clave }] : [],
    ),
    ...vistos.map((visto, indice) => ({
      src: visto.url,
      alt: visto.nombre,
      tipo: 'nueva' as const,
      indice,
    })),
  ];

  function quitarEnVisor(posicion: number) {
    const foto = ampliables[posicion];
    if (!foto) return;
    if (foto.tipo === 'existente') onQuitarExistente?.(foto.clave);
    else onQuitar(foto.indice);
  }

  return (
    <FotosConVisor fotos={ampliables} onQuitar={quitarEnVisor}>
      {(abrir) => (
    <div {...soltar} className={cn('flex gap-3', movil ? 'flex-col' : 'items-start')}>
      <label
        htmlFor={id}
        className={cn(
          'flex shrink-0 cursor-pointer items-center justify-center rounded-admin-control border border-dashed bg-crema-tono px-4 t-control text-negro',
          movil ? 'h-(--size-control-admin) w-full' : 'h-mosaico-foto w-agregar-foto',
          bordeSoltar,
        )}
      >
        {texto}
      </label>
      <div className={cn('relative min-w-0', movil ? 'w-full' : 'flex-1')}>
      <div
        ref={pista}
        onScroll={medir}
        className="flex flex-nowrap items-start gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {existentes.map((foto) => (
          <span
            key={foto.clave}
            data-foto=""
            className="relative size-mosaico-foto shrink-0 overflow-hidden rounded-admin-control bg-crema-tono"
          >
            {foto.src ? (
              <button
                type="button"
                className="size-full cursor-pointer"
                aria-label={etiquetaDeAmpliacion(
                  ampliables.findIndex((item) => item.src === foto.src),
                  ampliables.length,
                )}
                onClick={() => abrir(ampliables.findIndex((item) => item.src === foto.src))}
              >
                <img src={foto.src} alt={foto.nombre} className="size-full object-cover" />
              </button>
            ) : null}
            {onQuitarExistente ? (
              <BotonQuitar onClick={() => onQuitarExistente(foto.clave)} />
            ) : null}
          </span>
        ))}
        {vistos.map((visto, indice) => (
          <span
            key={visto.url}
            data-foto=""
            className="relative size-mosaico-foto shrink-0 overflow-hidden rounded-admin-control bg-crema-tono"
          >
            <button
              type="button"
              className="size-full cursor-pointer"
              aria-label={etiquetaDeAmpliacion(
                ampliables.findIndex((item) => item.src === visto.url),
                ampliables.length,
              )}
              onClick={() => abrir(ampliables.findIndex((item) => item.src === visto.url))}
            >
              <img src={visto.url} alt={visto.nombre} className="size-full object-cover" />
            </button>
            <BotonQuitar onClick={() => onQuitar(indice)} />
          </span>
        ))}
      </div>
      {movil && (puedeIzquierda || puedeDerecha) ? (
        <div className="mt-2 flex justify-end gap-2">
          <BotonFila
            etiqueta={textos.fotosAnteriores}
            flotante={false}
            disabled={!puedeIzquierda}
            onClick={() => desplazar(-1)}
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </BotonFila>
          <BotonFila
            etiqueta={textos.masFotos}
            flotante={false}
            disabled={!puedeDerecha}
            onClick={() => desplazar(1)}
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </BotonFila>
        </div>
      ) : null}
      {!movil && puedeIzquierda ? (
        <BotonFila
          etiqueta={textos.fotosAnteriores}
          className="left-1"
          onClick={() => desplazar(-1)}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </BotonFila>
      ) : null}
      {!movil && puedeDerecha ? (
        <BotonFila etiqueta={textos.masFotos} className="right-1" onClick={() => desplazar(1)}>
          <ChevronRight className="size-4" aria-hidden="true" />
        </BotonFila>
      ) : null}
      </div>
    </div>
      )}
    </FotosConVisor>
  );
}

function BotonFila({
  etiqueta,
  className,
  onClick,
  children,
  flotante = true,
  disabled = false,
}: {
  etiqueta: string;
  className?: string;
  onClick: () => void;
  children: ReactNode;
  /** Sobre la foto en escritorio. En móvil va debajo de la fila. */
  flotante?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex cursor-pointer items-center justify-center rounded-full bg-naranja text-blanco shadow-soft disabled:cursor-default disabled:opacity-40',
        flotante ? 'absolute top-1/2 z-10 size-9 -translate-y-1/2' : 'size-11',
        className,
      )}
    >
      {children}
    </button>
  );
}

function BotonQuitar({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={textosAdmin.nuevaCampana.quitarFoto}
      onClick={onClick}
      className="absolute top-1.5 right-1.5 flex size-quitar-foto cursor-pointer items-center justify-center rounded-full border border-linea bg-blanco text-negro"
    >
      <X className="size-4" aria-hidden="true" />
    </button>
  );
}

export function ZonaFotos({
  id,
  texto,
  multiple = false,
  archivos,
  onArchivos,
  variante = 'apilada',
  existentes = [],
  onQuitarExistente,
  nota,
  maximoBytes,
  mensajeInvalido,
  toque = false,
}: ZonaFotosProps) {
  const errorId = useId();
  const [error, setError] = useState<string | null>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [vistos, setVistos] = useState<Vista[]>([]);
  const entradas = useRef(0);
  const vistosRef = useRef(vistos);
  const archivosRef = useRef(archivos);

  useEffect(() => {
    vistosRef.current = vistos;
  }, [vistos]);

  useEffect(() => {
    return () => {
      vistosRef.current.forEach((visto) => URL.revokeObjectURL(visto.url));
    };
  }, []);

  useEffect(() => {
    if (mismosArchivos(archivosRef.current, archivos)) {
      archivosRef.current = archivos;
      return;
    }
    archivosRef.current = archivos;
    setVistos((previos) => {
      previos.forEach((visto) => URL.revokeObjectURL(visto.url));
      return vistasDe(archivos);
    });
  }, [archivos]);

  function publicar(siguientes: File[]) {
    archivosRef.current = siguientes;
    vistos.forEach((visto) => URL.revokeObjectURL(visto.url));
    setVistos(vistasDe(siguientes));
    onArchivos(siguientes);
  }

  function recibir(lista: FileList | null) {
    if (!lista || lista.length === 0) return;
    const elegidos = [...lista];
    const limite =
      maximoBytes !== undefined && mensajeInvalido
        ? { maximoBytes, mensaje: mensajeInvalido }
        : undefined;
    for (const archivo of elegidos) {
      const mensaje = validarImagen(archivo, limite);
      if (mensaje) {
        setError(mensaje);
        return;
      }
    }
    setError(null);
    publicar(multiple ? [...archivos, ...elegidos] : elegidos.slice(0, 1));
  }

  function quitar(indice: number) {
    publicar(archivos.filter((_, posicion) => posicion !== indice));
  }

  function puedeSoltar(evento: DragEvent) {
    const tipos = evento.dataTransfer.types;
    if (tipos.length === 0) return true;
    return Array.from(tipos).includes('Files');
  }

  function alEntrar(evento: DragEvent) {
    if (!puedeSoltar(evento)) return;
    evento.preventDefault();
    entradas.current += 1;
    setArrastrando(true);
  }

  function alMover(evento: DragEvent) {
    if (!puedeSoltar(evento)) return;
    evento.preventDefault();
    evento.dataTransfer.dropEffect = 'copy';
  }

  function alSalir(evento: DragEvent) {
    if (!puedeSoltar(evento)) return;
    evento.preventDefault();
    entradas.current = Math.max(0, entradas.current - 1);
    if (entradas.current === 0) setArrastrando(false);
  }

  function alSoltar(evento: DragEvent) {
    if (!puedeSoltar(evento)) return;
    evento.preventDefault();
    entradas.current = 0;
    setArrastrando(false);
    recibir(evento.dataTransfer.files);
  }

  const soltar = {
    onDragEnter: alEntrar,
    onDragOver: alMover,
    onDragLeave: alSalir,
    onDrop: alSoltar,
  };
  const bordeSoltar = arrastrando ? 'border-negro' : 'border-linea';

  return (
    <div className="flex w-full flex-col gap-2">
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={multiple}
        className="sr-only"
        onChange={(event) => {
          recibir(event.target.files);
          event.target.value = '';
        }}
      />
      {variante === 'qr' ? (
        <div {...soltar}>
          <FilaQr
            id={id}
            texto={texto}
            nota={nota}
            vista={archivos.length > 0 ? vistos[0] : undefined}
            existente={existentes[0]}
            onQuitarVista={() => quitar(0)}
            onQuitarExistente={onQuitarExistente}
            toque={toque}
          />
        </div>
      ) : variante === 'mosaico' ? (
        <FilaMosaico
          id={id}
          texto={texto}
          bordeSoltar={bordeSoltar}
          soltar={soltar}
          existentes={existentes}
          vistos={vistos}
          onQuitar={quitar}
          onQuitarExistente={onQuitarExistente}
        />
      ) : vistos.length === 0 && existentes.length === 0 ? (
        <label
          htmlFor={id}
          {...soltar}
          className={cn(
            'flex h-zona-foto cursor-pointer items-center justify-center rounded-admin-control border border-dashed bg-crema-tono px-4 t-control text-negro',
            bordeSoltar,
          )}
        >
          {texto}
        </label>
      ) : (
        <div
          {...soltar}
          className={cn(
            'flex min-h-zona-foto flex-wrap items-center gap-2 rounded-admin-control border border-dashed bg-crema-tono p-2',
            bordeSoltar,
          )}
        >
          {existentes.map((foto) => (
            <span
              key={foto.clave}
              className="relative h-14 w-14 overflow-hidden rounded-btn bg-blanco"
            >
              {foto.src ? (
                <img src={foto.src} alt={foto.nombre} className="size-full object-cover" />
              ) : null}
              {onQuitarExistente ? (
                <BotonQuitar onClick={() => onQuitarExistente(foto.clave)} />
              ) : null}
            </span>
          ))}
          {vistos.map((visto, indice) => (
            <span key={visto.url} className="relative h-14 w-14 overflow-hidden rounded-btn">
              <img src={visto.url} alt={visto.nombre} className="size-full object-cover" />
              <BotonQuitar onClick={() => quitar(indice)} />
            </span>
          ))}
          <label htmlFor={id} className="cursor-pointer px-2 t-small text-negro">
            {texto}
          </label>
        </div>
      )}
      {nota && variante !== 'qr' ? <p className="t-small text-negro">{nota}</p> : null}
      {error ? (
        <p id={errorId} className="t-small text-naranja">
          {error}
        </p>
      ) : null}
    </div>
  );
}
