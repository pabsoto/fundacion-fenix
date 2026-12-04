import type { CSSProperties, ReactNode } from 'react';
import { useState } from 'react';
import { cn } from '@/lib/cn';

export type DoodleName = 'paw' | 'cat' | 'dog' | 'bone' | 'fish' | 'house' | 'sleepingCat' | 'bowl' | 'carrier';

const TRAZO = {
  opacity: 0.14,
  stroke: '#1C1C1C',
  strokeWidth: 5.54167,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

const DIBUJOS: Record<DoodleName, ReactNode> = {
  paw: (
    <g {...TRAZO}>
      <path d="M122.86 137.349C117.186 154.813 95.7309 163.495 74.9396 156.739C54.1483 149.984 41.8938 130.35 47.5684 112.885C53.2431 95.4201 74.6979 86.7386 95.4892 93.4941C116.281 100.25 128.535 119.884 122.86 137.349Z" />
      <path d="M62.1481 69.7381C62.6058 82.8469 55.184 93.7458 45.5709 94.0815C35.9578 94.4172 27.7937 84.0626 27.3359 70.9538C26.8782 57.845 34.3 46.9461 43.9131 46.6104C53.5262 46.2747 61.6903 56.6294 62.1481 69.7381Z" />
      <path d="M105.324 52.4046C102.97 65.7527 93.0342 75.1578 83.1308 73.4116C73.2274 71.6654 67.107 59.429 69.4607 46.0809C71.8143 32.7329 81.7506 23.3277 91.654 25.074C101.557 26.8202 107.678 39.0566 105.324 52.4046Z" />
      <path d="M144.416 70.4353C138.474 82.6175 126.33 88.9195 117.292 84.5111C108.253 80.1028 105.743 66.6535 111.685 54.4712C117.626 42.289 129.77 35.987 138.808 40.3953C147.847 44.8037 150.357 58.253 144.416 70.4353Z" />
      <path d="M163.875 115.318C155.8 125.654 143.109 129.233 135.529 123.311C127.949 117.389 128.351 104.209 136.426 93.8727C144.502 83.5366 157.193 79.9582 164.773 85.8802C172.353 91.8023 171.951 104.982 163.875 115.318Z" />
    </g>
  ),
  cat: (
    <g {...TRAZO}>
      <path d="M45 92 L40 38 L80 62 Q95 57 110 62 L150 38 L145 92 Q150 114 135 134 Q115 154 95 154 Q75 154 55 134 Q40 114 45 92 Z" />
      <circle cx="75" cy="98" r="4" />
      <circle cx="115" cy="98" r="4" />
      <path d="M89 112 L101 112 L95 119 Z" />
      <path d="M95 119 Q95 127 86 128 M95 119 Q95 127 104 128" />
      <path d="M66 114 L30 107 M66 123 L32 127 M124 114 L160 107 M124 123 L158 127" />
    </g>
  ),
  dog: (
    <g {...TRAZO}>
      <path d="M95 56 C115 56 130 64 136 76 C160 66 172 90 166 118 C162 136 146 134 140 118 C136 140 118 152 95 152 C72 152 54 140 50 118 C44 134 28 136 24 118 C18 90 30 66 54 76 C60 64 75 56 95 56 Z" />
      <path d="M136 76 Q144 96 140 118" />
      <path d="M54 76 Q46 96 50 118" />
      <circle cx="77" cy="101" r="4" />
      <circle cx="113" cy="101" r="4" />
      <ellipse cx="95" cy="116" rx="9" ry="6.5" />
      <path d="M95 122 Q95 132 85 133 M95 122 Q95 132 105 133" />
      <path d="M89 134 V140 Q95 148 101 140 V134" />
    </g>
  ),
  bone: (
    <g {...TRAZO} transform="rotate(-35 95 92)">
      <path d="M70 78 Q70 62 55 62 Q38 62 38 78 Q38 88 46 92 Q38 96 38 106 Q38 122 55 122 Q70 122 70 106 L120 106 Q120 122 135 122 Q152 122 152 106 Q152 96 144 92 Q152 88 152 78 Q152 62 135 62 Q120 62 120 78 Z" />
    </g>
  ),
  fish: (
    <g {...TRAZO}>
      <ellipse cx="48" cy="95" rx="19" ry="14" />
      <circle cx="43" cy="92" r="2.5" />
      <path d="M67 95 H140" />
      <path d="M140 95 L164 76 Q171 95 164 114 Z" />
      <path d="M82 95 L92 74 M82 95 L92 116 M100 95 L110 71 M100 95 L110 119 M118 95 L126 78 M118 95 L126 112" />
    </g>
  ),
  sleepingCat: (
    <g {...TRAZO}>
      <path d="M36 118 L38 84 L54 96 Q58 94 62 96 L78 84 L80 98 Q100 72 132 76 Q170 82 170 120 Q170 150 138 150 H68 Q38 150 36 118 Z" />
      <path d="M45 112 Q50 117 55 112 M61 112 Q66 117 71 112" />
      <circle cx="58" cy="123" r="2" />
      <path d="M168 128 Q150 142 110 138" />
      <path d="M110 96 Q116 108 112 118 M130 94 Q137 106 133 118" />
    </g>
  ),
  house: (
    <g {...TRAZO}>
      <path d="M24 92 L95 36 L166 92" />
      <path d="M45 80 V150 H145 V80" />
      <path d="M78 150 V120 Q78 102 95 102 Q112 102 112 120 V150" />
      <path d="M95 80 C84 72 84 62 91 61 C94 61 95 64 95 66 C95 64 96 61 99 61 C106 62 106 72 95 80 Z" />
    </g>
  ),
  bowl: (
    <g {...TRAZO}>
      <path d="M30 106 H160" />
      <path d="M40 106 L50 146 Q52 154 62 154 H128 Q138 154 140 146 L150 106" />
      <path d="M48 106 Q50 78 95 76 Q140 78 142 106" />
      <circle cx="70" cy="96" r="4" />
      <circle cx="90" cy="89" r="4" />
      <circle cx="112" cy="90" r="4" />
      <circle cx="128" cy="98" r="4" />
      <circle cx="102" cy="98" r="4" />
      <path d="M95 144 C84 136 83 124 90 123 C93 123 95 126 95 128 C95 126 97 123 100 123 C107 124 106 136 95 144 Z" />
    </g>
  ),
  carrier: (
    <g {...TRAZO}>
      <path d="M62 58 L60 30 L82 44 Q95 40 108 44 L130 30 L128 58 Q132 74 120 82 Q95 92 70 82 Q58 74 62 58 Z" />
      <path d="M72 86 Q52 112 52 138 Q52 162 78 162 H112 Q138 162 138 138 Q138 112 118 86" />
      <path d="M138 152 Q168 152 166 122 Q164 102 150 106" />
    </g>
  ),
};

interface DoodleIconProps {
  name: DoodleName;
  size?: number;
  rotate?: number;
  className?: string;
  style?: CSSProperties;
}

export function DoodleIcon({ name, size, rotate, className, style }: DoodleIconProps) {
  return (
    <svg
      viewBox="0 0 190 190"
      fill="none"
      width={size}
      height={size}
      aria-hidden="true"
      className={cn('pointer-events-none', className)}
      style={{
        ...(rotate != null ? { transform: `rotate(${rotate}deg)` } : null),
        ...style,
      }}
    >
      {DIBUJOS[name]}
    </svg>
  );
}

/** Un solo tamaño en toda la landing: el del Figma (190), un poco más grande. En móvil, más chico. */
const TAMANO = 'size-[104px] md:size-[210px]';

/** Mezcla de «Lo que hacemos». En móvil quedan tres; el pescado entra desde md. */
export function LoQueHacemosDoodles() {
  return (
    <>
      <DoodleIcon
        name="paw"
        rotate={15}
        className={cn('absolute top-2 right-0 md:top-6 md:right-2', TAMANO)}
      />
      <DoodleIcon
        name="cat"
        rotate={-12}
        className={cn('absolute top-14 -left-4 md:top-14 md:-left-6', TAMANO)}
      />
      <DoodleIcon
        name="bone"
        rotate={10}
        className={cn('absolute -bottom-6 -left-14 md:bottom-0 md:-left-16', TAMANO)}
      />
      <DoodleIcon
        name="fish"
        rotate={-8}
        className={cn('absolute -right-16 bottom-2 hidden md:block', TAMANO)}
      />
    </>
  );
}

/** Resultados: casita, perro, gatito durmiendo a media altura y huellita abajo. */
export function ResultadosDoodles() {
  return (
    <>
      <DoodleIcon
        name="dog"
        rotate={-18}
        className={cn('absolute top-10 -right-8 md:top-24 md:-right-10', TAMANO)}
      />
      <DoodleIcon
        name="house"
        rotate={8}
        className={cn('absolute top-4 left-1 md:top-2 md:left-6', TAMANO)}
      />
      <DoodleIcon
        name="sleepingCat"
        rotate={-16}
        className={cn('absolute top-[46%] -right-16 hidden md:block', TAMANO)}
      />
      <DoodleIcon
        name="paw"
        rotate={-24}
        className={cn('absolute bottom-10 -left-14 hidden md:block', TAMANO)}
      />
    </>
  );
}

/** Donar: hueso, gato y pescado, más al centro del borde que en las esquinas de arriba. */
export function DonarDoodles() {
  return (
    <>
      <DoodleIcon
        name="bone"
        rotate={-14}
        className={cn('absolute top-1/3 -left-14 md:top-[18%] md:-left-12', TAMANO)}
      />
      <DoodleIcon
        name="cat"
        rotate={16}
        className={cn('absolute right-0 bottom-6 md:right-4 md:bottom-8', TAMANO)}
      />
      <DoodleIcon
        name="fish"
        rotate={12}
        className={cn('absolute -top-8 right-4 hidden md:block', TAMANO)}
      />
    </>
  );
}

const DOODLES_LANDING: DoodleName[] = [
  'paw',
  'cat',
  'dog',
  'bone',
  'fish',
  'house',
  'sleepingCat',
  'bowl',
  'carrier',
];

/** Sitios fijos alrededor de la tarjeta. Al recargar solo cambia qué doodle ocupa cada uno. */
const LUGARES_ACCESO: { rotate: number; style: CSSProperties }[] = [
  { rotate: -14, style: { top: '3%', left: '2%' } },
  { rotate: 18, style: { top: '5%', right: '3%' } },
  { rotate: -22, style: { top: '38%', left: '-4%' } },
  { rotate: 14, style: { top: '42%', right: '-5%' } },
  { rotate: 12, style: { bottom: '4%', left: '4%' } },
  { rotate: -18, style: { bottom: '6%', right: '4%' } },
  { rotate: -8, style: { top: '1%', left: '42%' } },
  { rotate: 11, style: { top: '24%', left: '16%' } },
  { rotate: -13, style: { top: '26%', right: '16%' } },
];

function barajar<T>(items: readonly T[]): T[] {
  const copia = [...items];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const actual = copia[i];
    copia[i] = copia[j];
    copia[j] = actual;
  }
  return copia;
}

export function AccesoDoodles() {
  const [nombres] = useState(() => barajar(DOODLES_LANDING));

  return (
    <>
      {LUGARES_ACCESO.map((lugar, indice) => (
        <DoodleIcon
          key={indice}
          name={nombres[indice]}
          rotate={lugar.rotate}
          className="absolute size-[120px] md:size-[210px]"
          style={lugar.style}
        />
      ))}
    </>
  );
}
