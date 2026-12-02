import type { ReactNode } from "react";

/**
 * Vector flags for each AV territorial division, used both as SVG `<pattern>`
 * fills inside the territorial pie chart and as compact swatches in the legend.
 *
 * ViewBox is fixed at 120x80 (3:2) so every flag scales cleanly with
 * `preserveAspectRatio="xMidYMid slice"` inside any slice bounding box.
 */

const STAR_POINTS = (cx: number, cy: number, outerR: number, innerR: number): string => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(" ");
};

const MADRID_STARS: Array<[number, number]> = [
  [24, 28],
  [48, 28],
  [72, 28],
  [96, 28],
  [36, 54],
  [60, 54],
  [84, 54],
];

const SENYERA_RED_Y = [8.89, 26.67, 44.44, 62.22];

function flagSlug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
}

export function territorialFlagPatternId(prefix: string, territory: string): string {
  return `${prefix}-flag-${flagSlug(territory)}`;
}

export function renderTerritorialFlagArtwork(territory: string): ReactNode {
  switch (flagSlug(territory)) {
    case "galicia":
      return (
        <>
          <rect width="120" height="80" fill="#FFFFFF" />
          <polygon points="0,0 24,0 120,64 120,80 96,80 0,16" fill="#009AD8" />
        </>
      );

    case "norte":
      // País Vasco (Ikurriña)
      return (
        <>
          <rect width="120" height="80" fill="#D52B1E" />
          <line x1="0" y1="0" x2="120" y2="80" stroke="#009B48" strokeWidth="18" />
          <line x1="120" y1="0" x2="0" y2="80" stroke="#009B48" strokeWidth="18" />
          <rect x="0" y="32" width="120" height="16" fill="#FFFFFF" />
          <rect x="52" y="0" width="16" height="80" fill="#FFFFFF" />
        </>
      );

    case "cataluna":
      // Senyera
      return (
        <>
          <rect width="120" height="80" fill="#FCDD09" />
          {SENYERA_RED_Y.map((y) => (
            <rect key={y} x="0" y={y} width="120" height="8.89" fill="#DA121A" />
          ))}
        </>
      );

    case "este":
      // Comunidad Valenciana
      return (
        <>
          <rect width="120" height="80" fill="#FCDD09" />
          {SENYERA_RED_Y.map((y) => (
            <rect key={y} x="0" y={y} width="120" height="8.89" fill="#DA121A" />
          ))}
          <rect x="0" y="0" width="32" height="80" fill="#0052A5" />
          <rect x="30" y="0" width="3" height="80" fill="#FCDD09" />
        </>
      );

    case "sur":
      // Andalucía
      return (
        <>
          <rect x="0" y="0" width="120" height="26.7" fill="#007A3D" />
          <rect x="0" y="26.7" width="120" height="26.7" fill="#FFFFFF" />
          <rect x="0" y="53.3" width="120" height="26.7" fill="#007A3D" />
        </>
      );

    case "gc":
      // Canarias
      return (
        <>
          <rect x="0" y="0" width="40" height="80" fill="#FFFFFF" />
          <rect x="40" y="0" width="40" height="80" fill="#0066B3" />
          <rect x="80" y="0" width="40" height="80" fill="#FFD100" />
        </>
      );

    case "centro":
      // Comunidad de Madrid
      return (
        <>
          <rect width="120" height="80" fill="#C60B1E" />
          {MADRID_STARS.map(([cx, cy]) => (
            <polygon
              key={`${cx}-${cy}`}
              points={STAR_POINTS(cx, cy, 8.2, 3.3)}
              fill="#FFFFFF"
            />
          ))}
        </>
      );

    default:
      return <rect width="120" height="80" fill="#94A3B8" />;
  }
}

export function TerritorialFlagDefs({
  prefix,
  territories,
}: {
  prefix: string;
  territories: readonly string[];
}) {
  return (
    <defs>
      {territories.map((territory) => (
        <pattern
          key={territory}
          id={territorialFlagPatternId(prefix, territory)}
          patternUnits="objectBoundingBox"
          width="1"
          height="1"
          viewBox="0 0 120 80"
          preserveAspectRatio="xMidYMid slice"
        >
          {renderTerritorialFlagArtwork(territory)}
        </pattern>
      ))}
    </defs>
  );
}

export function TerritorialFlagSwatch({
  territory,
  className = "h-[1.05cqi] w-[1.55cqi] shrink-0 rounded-[2px] border border-border/80",
}: {
  territory: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 80"
      aria-hidden="true"
      className={className}
      preserveAspectRatio="xMidYMid slice"
    >
      {renderTerritorialFlagArtwork(territory)}
    </svg>
  );
}
