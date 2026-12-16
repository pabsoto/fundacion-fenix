import { useEffect, useState } from 'react';
import {
  Calendar,
  Cat,
  ChevronDown,
  ChevronUp,
  Download,
  Heart,
  MapPin,
  Mars,
  PawPrint,
  Phone,
  Plus,
  User,
  Venus,
} from 'lucide-react';
import { textosAdmin } from '@/content/textos-admin';
import { formatNumber } from '@/lib/format';
import {
  estaAdoptado,
  type Animal,
  type Especie,
  type FiltroAnimales,
  type Pagina,
  type Sexo,
} from '@/types/admin';
import { BotonPildora } from '@/components/admin/ui/BotonPildora';
import { EnlaceTelefono } from '@/components/admin/ui/EnlaceTelefono';
import { FotoMarco, FotosConVisor } from '@/components/admin/ui/FotoMarco';
import { etiquetaDeAmpliacion } from '@/components/admin/ui/etiquetaAmpliacion';
import { SearchInput } from '@/components/admin/ui/SearchInput';
import { ChipFiltro } from '@/components/admin/ui/ChipFiltro';
import { cn } from '@/lib/cn';

const MESES_CORTOS = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
] as const;

const icono = 'size-4';

function textoEspecie(especie: Especie) {
  return especie === 'perro' ? textosAdmin.registrarAnimal.perro : textosAdmin.registrarAnimal.gato;
}

function textoSexo(sexo: Sexo | null) {
  if (sexo === 'macho') return textosAdmin.registrarAnimal.macho;
  if (sexo === 'hembra') return textosAdmin.registrarAnimal.hembra;
  return '';
}

function textoEdad(edad: Animal['edad']) {
  if (!edad) return '';
  if (edad.unidad === 'meses') {
    const unidad = edad.valor === 1 ? textosAdmin.animales.mes : textosAdmin.animales.meses;
    return `${edad.valor} ${unidad}`;
  }
  const unidad = edad.valor === 1 ? textosAdmin.animales.ano : textosAdmin.animales.anios;
  return `${edad.valor} ${unidad}`;
}

function fechaCorta(iso: string | null): string {
  if (!iso) return textosAdmin.animales.sinAdoptante;
  const [anio, mes, dia] = iso.split('-').map(Number);
  const nombre = mes ? MESES_CORTOS[mes - 1] : undefined;
  if (!anio || !dia || !nombre) return textosAdmin.animales.sinAdoptante;
  return `${dia} ${nombre} ${anio}`;
}

function lineaDe(animal: Animal): string {
  const partes: string[] = [textoEspecie(animal.especie)];
  const sexo = textoSexo(animal.sexo);
  const edad = textoEdad(animal.edad);
  if (sexo) partes.push(sexo);
  if (edad) partes.push(edad);
  return partes.join(' · ');
}

function fuenteVisible(valor: string | null): string | null {
  if (!valor) return null;
  if (
    valor.startsWith('blob:') ||
    valor.startsWith('data:') ||
    valor.startsWith('http') ||
    valor.startsWith('/')
  ) {
    return valor;
  }
  return null;
}

function inicialDe(nombre: string): string {
  const letra = Array.from(nombre.trim())[0];
  return letra ? letra.toLocaleUpperCase('es') : '';
}

function cifrasDe(items: Animal[]) {
  return items.reduce(
    (acc, animal) => {
      if (animal.especie === 'perro') acc.perros += 1;
      else acc.gatos += 1;
      if (animal.sexo === 'macho') acc.machos += 1;
      if (animal.sexo === 'hembra') acc.hembras += 1;
      if (estaAdoptado(animal)) acc.adoptados += 1;
      return acc;
    },
    { perros: 0, gatos: 0, machos: 0, hembras: 0, adoptados: 0 },
  );
}

function AvatarAnimal({ nombre, foto }: { nombre: string; foto: string | null }) {
  const [rota, setRota] = useState(false);
  const src = rota ? null : fuenteVisible(foto);

  return (
    <span className="bg-crema-tono flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full">
      {src ? (
        <img src={src} alt="" className="size-full object-cover" onError={() => setRota(true)} />
      ) : (
        <span className="t-inicial-movil text-negro">{inicialDe(nombre)}</span>
      )}
    </span>
  );
}

function FotosAnimal({
  ingreso,
  adopcion,
  mostrarAdopcion,
  alIngresar,
  enSuAdopcion,
}: {
  ingreso: string | null;
  adopcion: string | null;
  mostrarAdopcion: boolean;
  alIngresar: string;
  enSuAdopcion: string;
}) {
  const lista = [{ src: ingreso, etiqueta: alIngresar }];
  if (mostrarAdopcion) lista.push({ src: adopcion, etiqueta: enSuAdopcion });
  const ampliables = lista.flatMap((foto) => (foto.src ? [{ src: foto.src, alt: foto.etiqueta }] : []));

  return (
    <FotosConVisor fotos={ampliables}>
      {(abrir) => (
        <div className="flex gap-2">
          {lista.map((foto) => {
            const indice = ampliables.findIndex(
              (item) => item.src === foto.src && item.alt === foto.etiqueta,
            );
            return (
              <FotoMarco
                key={foto.etiqueta}
                src={foto.src}
                etiqueta={foto.etiqueta}
                onAmpliar={indice >= 0 ? () => abrir(indice) : undefined}
                etiquetaAmpliar={
                  indice >= 0 ? etiquetaDeAmpliacion(indice, ampliables.length) : undefined
                }
              />
            );
          })}
        </div>
      )}
    </FotosConVisor>
  );
}

type AdminAnimalesMovilProps = {
  datos: Pagina<Animal>;
  filtro: FiltroAnimales;
  onFiltro: (filtro: FiltroAnimales) => void;
  onCrear: () => void;
  onEditar: (animal: Animal) => void;
  onCargarMas: () => void;
  cargandoMas: boolean;
  onExport: () => void;
  exportarDeshabilitado: boolean;
  tituloExportar?: string;
  busqueda: string;
  onBusqueda: (valor: string) => void;
  consulta: string;
  onLimpiarBusqueda: () => void;
  seleccionId: string | null;
  onSeleccionar: (id: string | null) => void;
};

export function AdminAnimalesMovil({
  datos,
  filtro,
  onFiltro,
  onCrear,
  onEditar,
  onCargarMas,
  cargandoMas,
  onExport,
  exportarDeshabilitado,
  tituloExportar,
  busqueda,
  onBusqueda,
  consulta,
  onLimpiarBusqueda,
  seleccionId,
  onSeleccionar,
}: AdminAnimalesMovilProps) {
  const textos = textosAdmin.animales;
  const [resumenAbierto, setResumenAbierto] = useState(false);
  const [abiertas, setAbiertas] = useState<string[]>(() => (seleccionId ? [seleccionId] : []));

  useEffect(() => {
    if (!seleccionId) return;
    setAbiertas((actual) => (actual.includes(seleccionId) ? actual : [...actual, seleccionId]));
  }, [seleccionId]);

  const [fabCompacto, setFabCompacto] = useState(false);

  function alternar(id: string) {
    const abierta = abiertas.includes(id);
    const siguientes = abierta ? abiertas.filter((item) => item !== id) : [...abiertas, id];
    setAbiertas(siguientes);
    onSeleccionar(abierta ? (siguientes.at(-1) ?? null) : id);
  }
  const cifras = cifrasDe(datos.items);
  const adoptados =
    filtro === 'adoptados' ? datos.total : filtro === 'en-la-fundacion' ? 0 : cifras.adoptados;
  const hayMas = datos.pagina < datos.totalPaginas;

  useEffect(() => {
    function alScroll() {
      setFabCompacto(window.scrollY > 8);
    }
    alScroll();
    window.addEventListener('scroll', alScroll, { passive: true });
    return () => window.removeEventListener('scroll', alScroll);
  }, []);

  return (
    <div className="flex flex-col gap-(--spacing-bloque-movil) pb-(--spacing-libre-fab)">
      <SearchInput
        className="h-(--size-control-admin) w-full"
        value={busqueda}
        onChange={onBusqueda}
        onClear={onLimpiarBusqueda}
        placeholder={textos.buscar}
        ariaLabel={textos.buscar}
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <ChipFiltro
            activo={filtro === 'todos'}
            className="h-11 shrink-0 whitespace-nowrap px-3.5"
            onClick={() => onFiltro('todos')}
          >
            {textos.filtros.todos}
          </ChipFiltro>
          <ChipFiltro
            activo={filtro === 'adoptados'}
            className="h-11 shrink-0 whitespace-nowrap px-3.5"
            onClick={() => onFiltro('adoptados')}
          >
            {textos.filtros.adoptados}
          </ChipFiltro>
          <ChipFiltro
            activo={filtro === 'en-la-fundacion'}
            className="h-11 shrink-0 whitespace-nowrap px-3.5"
            onClick={() => onFiltro('en-la-fundacion')}
          >
            {textos.filtros.enLaFundacion}
          </ChipFiltro>
        </div>
        <button
          type="button"
          className="border-negro bg-blanco flex size-11 shrink-0 items-center justify-center rounded-pill border disabled:opacity-50"
          aria-label={textos.exportar}
          title={tituloExportar ?? textos.exportar}
          disabled={exportarDeshabilitado}
          onClick={onExport}
        >
          <Download className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="bg-crema-tono flex flex-col rounded-admin py-3 pr-3 pl-4">
        <button
          type="button"
          className="flex min-h-11 w-full items-center gap-2.5 text-left"
          aria-expanded={resumenAbierto}
          onClick={() => setResumenAbierto((abierto) => !abierto)}
        >
          <span className="t-resumen-movil text-naranja shrink-0">
            {formatNumber(datos.total, 'es')}
          </span>
          <span className="t-control text-negro min-w-0 flex-1">{textos.resumenLinea(datos.total, adoptados)}</span>
          {resumenAbierto ? (
            <ChevronUp className="size-5 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="size-5 shrink-0" aria-hidden="true" />
          )}
        </button>
        {resumenAbierto ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(
              [
                [textos.resumenTarjetas.perros, cifras.perros],
                [textos.resumenTarjetas.gatos, cifras.gatos],
                [textos.resumenTarjetas.machos, cifras.machos],
                [textos.resumenTarjetas.hembras, cifras.hembras],
              ] as const
            ).map(([etiqueta, valor]) => (
              <div key={etiqueta} className="bg-blanco flex flex-col gap-1 rounded-card p-3.5">
                <p className="t-nota text-negro">{etiqueta}</p>
                <p className="t-detalle text-negro">{formatNumber(valor, 'es')}</p>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {datos.total === 0 && consulta ? (
        <div className="flex flex-col items-start gap-4">
          <p className="t-control text-negro">{textos.sinResultados(consulta)}</p>
          <BotonPildora variante="ghost" onClick={onLimpiarBusqueda}>
            {textos.limpiarBusqueda}
          </BotonPildora>
        </div>
      ) : null}

      {datos.total === 0 && !consulta ? (
        <div className="border-linea flex flex-col items-center gap-4 rounded-admin border px-6 py-10 text-center">
          <PawPrint className="size-8" aria-hidden="true" />
          <p className="t-control text-negro">{textos.vacioTitulo}</p>
          <BotonPildora onClick={onCrear}>{textos.registrarCorta}</BotonPildora>
        </div>
      ) : null}

      <ul className="flex flex-col gap-3">
        {datos.items.map((animal) => {
          const abierta = abiertas.includes(animal.id);
          const adoptado = estaAdoptado(animal);
          return (
            <li
              key={animal.id}
              className="border-negro bg-blanco shadow-tarjeta-movil rounded-admin border p-4"
            >
              <button
                type="button"
                className="flex w-full items-center gap-3 text-left"
                aria-expanded={abierta}
                onClick={() => alternar(animal.id)}
              >
                <AvatarAnimal nombre={animal.nombre} foto={animal.fotoIngreso} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="t-nombre-movil text-negro truncate">{animal.nombre}</span>
                  <span className="t-nota text-negro truncate">{lineaDe(animal)}</span>
                  <span className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'size-2.5 shrink-0 rounded-full border border-negro',
                        adoptado ? 'bg-amarillo' : 'bg-transparent',
                      )}
                    />
                    <span className="t-nota text-negro">
                      {adoptado ? textosAdmin.estado.adoptado : textosAdmin.estado.enLaFundacion}
                    </span>
                  </span>
                </span>
                {abierta ? (
                  <ChevronUp className="size-5 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="size-5 shrink-0" aria-hidden="true" />
                )}
              </button>
              {abierta ? (
                <div className="border-linea mt-4 flex flex-col gap-4 border-t pt-4">
                  <FotosAnimal
                    ingreso={fuenteVisible(animal.fotoIngreso)}
                    adopcion={fuenteVisible(animal.fotoAdopcion)}
                    mostrarAdopcion={adoptado}
                    alIngresar={textos.alIngresar}
                    enSuAdopcion={textos.enSuAdopcion}
                  />
                  <dl>
                    <Fila
                      icono={
                        animal.especie === 'gato' ? (
                          <Cat className={icono} aria-hidden="true" />
                        ) : (
                          <PawPrint className={icono} aria-hidden="true" />
                        )
                      }
                      etiqueta={textos.columnas.especie}
                      valor={textoEspecie(animal.especie)}
                    />
                    <Fila
                      icono={
                        animal.sexo === 'hembra' ? (
                          <Venus className={icono} aria-hidden="true" />
                        ) : (
                          <Mars className={icono} aria-hidden="true" />
                        )
                      }
                      etiqueta={textos.columnas.sexo}
                      valor={textoSexo(animal.sexo) || textos.sinAdoptante}
                    />
                    <Fila
                      icono={<Calendar className={icono} aria-hidden="true" />}
                      etiqueta={textos.columnas.edad}
                      valor={textoEdad(animal.edad) || textos.sinAdoptante}
                    />
                    <Fila
                      icono={<Calendar className={icono} aria-hidden="true" />}
                      etiqueta={textos.ingreso}
                      valor={fechaCorta(animal.fechaIngreso)}
                    />
                    <Fila
                      icono={<Heart className={icono} aria-hidden="true" />}
                      etiqueta={textos.columnas.estado}
                      valor={adoptado ? textosAdmin.estado.adoptado : textosAdmin.estado.enLaFundacion}
                      divisor={!adoptado}
                    />
                    {adoptado ? (
                      <>
                        <Fila
                          icono={<User className={icono} aria-hidden="true" />}
                          etiqueta={textos.columnas.adoptadoPor}
                          valor={animal.adoptadoPor ?? textos.sinAdoptante}
                          divisor={false}
                        />
                        <Fila
                          icono={<MapPin className={icono} aria-hidden="true" />}
                          etiqueta={textos.direccion}
                          valor={animal.direccionAdoptante ?? textos.sinAdoptante}
                          divisor={false}
                        />
                        <Fila
                          icono={<Phone className={icono} aria-hidden="true" />}
                          etiqueta={textos.telefono}
                          valor={
                            animal.telefonoAdoptante ? (
                              <EnlaceTelefono telefono={animal.telefonoAdoptante} />
                            ) : (
                              textos.sinAdoptante
                            )
                          }
                          divisor={false}
                        />
                      </>
                    ) : null}
                  </dl>
                  <BotonPildora variante="ghost" className="w-full" onClick={() => onEditar(animal)}>
                    {textos.editarRegistro}
                  </BotonPildora>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      {datos.total > 0 ? (
        <p className="t-nota text-negro text-center">
          {textos.mostrandoDe(datos.items.length, datos.total)}
        </p>
      ) : null}

      {hayMas ? (
        <BotonPildora variante="ghost" className="w-full" disabled={cargandoMas} onClick={onCargarMas}>
          {textos.cargarMas}
        </BotonPildora>
      ) : null}

      <button
        type="button"
        className={cn(
          'bg-naranja text-blanco shadow-fab-admin fixed z-30 flex items-center justify-center rounded-pill',
          'right-(--spacing-nav-movil-x) bottom-[calc(var(--spacing-fab-sobre-barra)+max(var(--spacing-barra-inferior-pb),env(safe-area-inset-bottom,0px)))]',
          fabCompacto ? 'size-14' : 'h-14 gap-2 pr-5 pl-4',
        )}
        onClick={onCrear}
      >
        <Plus className="size-5 shrink-0" aria-hidden="true" />
        {fabCompacto ? (
          <span className="sr-only">{textos.registrarCorta}</span>
        ) : (
          <span className="t-nav">{textos.registrarCorta}</span>
        )}
      </button>
    </div>
  );
}

function Fila({
  icono: iconoFila,
  etiqueta,
  valor,
  divisor = true,
}: {
  icono: React.ReactNode;
  etiqueta: string;
  valor: React.ReactNode;
  divisor?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex min-h-dato-admin items-center justify-between gap-3 py-2',
        divisor && 'border-linea border-b',
      )}
    >
      <dt className="t-nav text-negro flex shrink-0 items-center gap-2.5">
        {iconoFila}
        {etiqueta}
      </dt>
      <dd className="t-nav text-negro min-w-0 text-right whitespace-normal">{valor}</dd>
    </div>
  );
}
