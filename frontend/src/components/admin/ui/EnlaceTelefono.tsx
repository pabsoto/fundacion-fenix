type EnlaceTelefonoProps = {
  telefono: string;
};

/** El texto se muestra tal cual. El enlace marca solo dígitos y el + inicial. */
export function EnlaceTelefono({ telefono }: EnlaceTelefonoProps) {
  const marcado = telefono.replace(/[\s()-]/g, '');
  return (
    <a href={`tel:${marcado}`} className="inline-flex min-h-11 items-center text-negro no-underline">
      {telefono}
    </a>
  );
}
