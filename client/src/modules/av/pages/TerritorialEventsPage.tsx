import { useId, useMemo, useState } from "react";
import type { DeckPage, InformeMonthlyDataset } from "@shared/informe";
import {
  DEFAULT_TERRITORIALES_DATA,
  TERRITORIOS_LABELS,
} from "@shared/informe";
import EditableText from "@/components/deck/EditableText";
import SlideHeading from "@/components/deck/SlideHeading";
import {
  renderTerritorialFlagArtwork,
  territorialFlagSlug,
} from "./territorialFlags";

interface TerritorialEventsPageProps {
  page: DeckPage;
  monthly: InformeMonthlyDataset;
  editing: boolean;
  onChange: (patch: Partial<DeckPage>) => void;
}

interface PieSliceGeometry {
  name: string;
  value: number;
  percent: number;
  path: string;
  bbox: { x: number; y: number; width: number; height: number };
  labelX: number;
  labelY: number;
}

const PIE_SIZE = 360;
const PIE_CX = PIE_SIZE / 2;
const PIE_CY = PIE_SIZE / 2;
const PIE_RADIUS = 166;

function polarPoint(cx: number, cy: number, r: number, angleRad: number) {
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  };
}

/**
 * Computes exact SVG wedge path, tight bounding box (so each community flag
 * fills its slice cleanly without distorting), and badge coordinates.
 */
function buildPieSlices(
  entries: Array<{ name: string; value: number }>,
  total: number
): PieSliceGeometry[] {
  if (entries.length === 0 || total <= 0) return [];

  let currentAngle = -Math.PI / 2; // 12 o'clock, clockwise

  return entries.map((entry) => {
    const share = entry.value / total;
    const sweep = share * Math.PI * 2;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sweep;
    const midAngle = startAngle + sweep / 2;
    currentAngle = endAngle;

    let path: string;
    let bbox: { x: number; y: number; width: number; height: number };

    if (share >= 0.9999) {
      // Full-circle single slice
      path = [
        `M ${PIE_CX} ${PIE_CY - PIE_RADIUS}`,
        `A ${PIE_RADIUS} ${PIE_RADIUS} 0 1 1 ${PIE_CX} ${PIE_CY + PIE_RADIUS}`,
        `A ${PIE_RADIUS} ${PIE_RADIUS} 0 1 1 ${PIE_CX} ${PIE_CY - PIE_RADIUS}`,
        "Z",
      ].join(" ");
      bbox = {
        x: PIE_CX - PIE_RADIUS,
        y: PIE_CY - PIE_RADIUS,
        width: PIE_RADIUS * 2,
        height: PIE_RADIUS * 2,
      };
    } else {
      const start = polarPoint(PIE_CX, PIE_CY, PIE_RADIUS, startAngle);
      const end = polarPoint(PIE_CX, PIE_CY, PIE_RADIUS, endAngle);
      const largeArc = sweep > Math.PI ? 1 : 0;
      path = [
        `M ${PIE_CX.toFixed(2)} ${PIE_CY.toFixed(2)}`,
        `L ${start.x.toFixed(2)} ${start.y.toFixed(2)}`,
        `A ${PIE_RADIUS} ${PIE_RADIUS} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`,
        "Z",
      ].join(" ");

      let minX = PIE_CX;
      let maxX = PIE_CX;
      let minY = PIE_CY;
      let maxY = PIE_CY;
      const steps = Math.max(12, Math.ceil((sweep / Math.PI) * 32));
      for (let i = 0; i <= steps; i += 1) {
        const pt = polarPoint(
          PIE_CX,
          PIE_CY,
          PIE_RADIUS,
          startAngle + (sweep * i) / steps
        );
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
      }
      bbox = {
        x: minX,
        y: minY,
        width: Math.max(1, maxX - minX),
        height: Math.max(1, maxY - minY),
      };
    }

    const labelFactor = share < 0.08 ? 0.77 : 0.6;
    const labelPt = polarPoint(PIE_CX, PIE_CY, PIE_RADIUS * labelFactor, midAngle);

    return {
      name: entry.name,
      value: entry.value,
      percent: share * 100,
      path,
      bbox,
      labelX: labelPt.x,
      labelY: labelPt.y,
    };
  });
}

function formatMonthCell(value: number): string {
  return value > 0 ? String(value) : "";
}

export default function TerritorialEventsPage({
  page,
  monthly,
  editing,
  onChange,
}: TerritorialEventsPageProps) {
  const rawUid = useId();
  const clipPrefix = rawUid.replace(/[^a-zA-Z0-9_-]/g, "");
  const [hovered, setHovered] = useState<string | null>(null);

  const setSlot = (key: string) => (value: string) =>
    onChange({ text: { ...page.text, [key]: value } });

  const territorialesData =
    monthly.territoriales ?? DEFAULT_TERRITORIALES_DATA;

  const meses = territorialesData.meses ?? DEFAULT_TERRITORIALES_DATA.meses;
  const totales = territorialesData.totales ?? DEFAULT_TERRITORIALES_DATA.totales;

  const pieData = useMemo(() => {
    return TERRITORIOS_LABELS.map((dt) => ({
      name: dt,
      value: totales[dt] ?? 0,
    })).filter((entry) => entry.value > 0);
  }, [totales]);

  const totalEventos =
    totales.Total ??
    totales.total ??
    pieData.reduce((acc, it) => acc + it.value, 0);

  const slices = useMemo(
    () => buildPieSlices(pieData, totalEventos),
    [pieData, totalEventos]
  );

  // Use imported A16 summary by default; only a deliberate manual override
  // (resumenOverride) takes precedence so stale legacy notes never mask A16.
  const importedResumen =
    monthly.territoriales?.resumen?.trim() ||
    DEFAULT_TERRITORIALES_DATA.resumen;
  const bodyText =
    page.text.resumenOverride?.trim()
      ? page.text.resumenOverride
      : importedResumen;

  const hoveredSlice = hovered
    ? slices.find((slice) => slice.name === hovered) ?? null
    : null;

  return (
    <div className="@container flex h-full w-full flex-col text-foreground">
      <SlideHeading
        service={page.text.subtitle ?? "AUDIOVISUALES"}
        title={page.text.title ?? "2.1 Territoriales"}
        editing={editing}
        onServiceChange={setSlot("subtitle")}
        onTitleChange={setSlot("title")}
      />

      <div className="mt-[1.1cqi] grid min-h-0 flex-1 grid-cols-12 gap-[1.4cqi]">
        {/* Left Column: Full Eventos Extr. table + Actuaciones destacadas (A16) */}
        <section
          aria-label="Tabla mensual de eventos extraordinarios por territorial"
          className="col-span-7 flex min-h-0 flex-col gap-[1cqi]"
        >
          <div className="flex shrink-0 flex-col rounded-lg border border-border/60 bg-card/40 p-[1cqi] shadow-sm">
            <div className="mb-[0.5cqi] flex items-center justify-between">
              <span className="font-mono text-[1.05cqi] uppercase tracking-wider text-muted-foreground">
                Eventos extraordinarios por mes
              </span>
              <span className="font-mono text-[1.05cqi] font-semibold tabular-nums text-foreground">
                Total: {totalEventos}
              </span>
            </div>

            <div className="min-h-0 overflow-hidden">
              <table className="w-full table-fixed border-collapse font-mono text-[0.95cqi] tabular-nums">
                <thead>
                  <tr className="bg-[var(--informe-serie-2)] text-white">
                    <th className="w-[17%] border border-border/40 px-[0.45cqi] py-[0.35cqi] text-left font-semibold">
                      Mes
                    </th>
                    <th className="border border-border/40 px-[0.25cqi] py-[0.35cqi] text-center font-semibold">
                      Galicia
                    </th>
                    <th className="border border-border/40 px-[0.25cqi] py-[0.35cqi] text-center font-semibold">
                      Norte
                    </th>
                    <th className="border border-border/40 px-[0.25cqi] py-[0.35cqi] text-center font-semibold">
                      Cataluña
                    </th>
                    <th className="border border-border/40 px-[0.25cqi] py-[0.35cqi] text-center font-semibold">
                      Este
                    </th>
                    <th className="border border-border/40 px-[0.25cqi] py-[0.35cqi] text-center font-semibold">
                      Sur
                    </th>
                    <th className="border border-border/40 px-[0.25cqi] py-[0.35cqi] text-center font-semibold">
                      GC
                    </th>
                    <th className="border border-border/40 px-[0.25cqi] py-[0.35cqi] text-center font-semibold">
                      Centro
                    </th>
                    <th className="w-[10%] border border-border/40 px-[0.25cqi] py-[0.35cqi] text-center font-bold">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {meses.map((row, idx) => (
                    <tr
                      key={row.mes}
                      className={
                        idx % 2 === 1 ? "bg-muted/25" : "bg-transparent"
                      }
                    >
                      <td className="border border-border/50 px-[0.45cqi] py-[0.28cqi] text-left font-semibold text-foreground">
                        {row.mes}
                      </td>
                      <td className="border border-border/50 px-[0.25cqi] py-[0.28cqi] text-center text-foreground">
                        {formatMonthCell(row.galicia)}
                      </td>
                      <td className="border border-border/50 px-[0.25cqi] py-[0.28cqi] text-center text-foreground">
                        {formatMonthCell(row.norte)}
                      </td>
                      <td className="border border-border/50 px-[0.25cqi] py-[0.28cqi] text-center text-foreground">
                        {formatMonthCell(row.cataluna)}
                      </td>
                      <td className="border border-border/50 px-[0.25cqi] py-[0.28cqi] text-center text-foreground">
                        {formatMonthCell(row.este)}
                      </td>
                      <td className="border border-border/50 px-[0.25cqi] py-[0.28cqi] text-center text-foreground">
                        {formatMonthCell(row.sur)}
                      </td>
                      <td className="border border-border/50 px-[0.25cqi] py-[0.28cqi] text-center text-foreground">
                        {formatMonthCell(row.gc)}
                      </td>
                      <td className="border border-border/50 px-[0.25cqi] py-[0.28cqi] text-center text-foreground">
                        {formatMonthCell(row.centro)}
                      </td>
                      <td className="border border-border/50 bg-muted/30 px-[0.25cqi] py-[0.28cqi] text-center font-semibold text-foreground">
                        {row.total}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[var(--informe-serie-4)] font-bold text-white">
                    <td className="border border-border/50 px-[0.45cqi] py-[0.35cqi] text-left">
                      Total
                    </td>
                    <td className="border border-border/50 px-[0.25cqi] py-[0.35cqi] text-center">
                      {totales.Galicia ?? 0}
                    </td>
                    <td className="border border-border/50 px-[0.25cqi] py-[0.35cqi] text-center">
                      {totales.Norte ?? 0}
                    </td>
                    <td className="border border-border/50 px-[0.25cqi] py-[0.35cqi] text-center">
                      {totales.Cataluña ?? 0}
                    </td>
                    <td className="border border-border/50 px-[0.25cqi] py-[0.35cqi] text-center">
                      {totales.Este ?? 0}
                    </td>
                    <td className="border border-border/50 px-[0.25cqi] py-[0.35cqi] text-center">
                      {totales.Sur ?? 0}
                    </td>
                    <td className="border border-border/50 px-[0.25cqi] py-[0.35cqi] text-center">
                      {totales.GC ?? 0}
                    </td>
                    <td className="border border-border/50 px-[0.25cqi] py-[0.35cqi] text-center">
                      {totales.Centro ?? 0}
                    </td>
                    <td className="border border-border/50 px-[0.25cqi] py-[0.35cqi] text-center">
                      {totalEventos}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Actuaciones destacadas (cell A16 from Eventos Extr.) */}
          <div className="flex min-h-0 flex-1 flex-col rounded-lg border border-border/60 bg-card/40 p-[1cqi] shadow-sm">
            <div className="mb-[0.35cqi] border-b border-border/40 pb-[0.25cqi]">
              <span className="font-mono text-[0.95cqi] uppercase tracking-wider text-muted-foreground">
                Actuaciones destacadas
              </span>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden font-mono text-[0.9cqi] leading-relaxed text-foreground">
              {editing ? (
                <EditableText
                  value={bodyText}
                  ariaLabel="Resumen mensual de actuaciones destacadas"
                  editing={editing}
                  onChange={setSlot("resumenOverride")}
                  multiline
                  className="h-full w-full rounded border border-border/80 bg-background/80 p-1.5 font-mono text-[0.9cqi]"
                />
              ) : (
                <div className="whitespace-pre-line">{bodyText}</div>
              )}
            </div>
          </div>
        </section>

        {/* Right Column: Pure SVG Pie Chart with Community Flags inside each slice */}
        <section
          aria-label="Gráfico de distribución por territoriales"
          className="col-span-5 flex min-h-0 flex-col rounded-lg border border-border/60 bg-card/40 p-[1.2cqi] shadow-sm"
        >
          <div className="mb-[0.4cqi] flex items-center justify-between">
            <span className="font-mono text-[1.05cqi] uppercase tracking-wider text-muted-foreground">
              Distribución territorial
            </span>
            <span className="font-mono text-[1.05cqi] font-semibold tabular-nums text-foreground">
              {hoveredSlice
                ? `${hoveredSlice.name}: ${hoveredSlice.value} (${hoveredSlice.percent.toFixed(1)} %)`
                : `${totalEventos} eventos`}
            </span>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center">
            <svg
              viewBox={`0 0 ${PIE_SIZE} ${PIE_SIZE}`}
              role="img"
              aria-label="Gráfico circular de eventos extraordinarios por territorial con banderas"
              className="h-full max-h-full w-full max-w-full"
            >
              <defs>
                {slices.map((slice) => (
                  <clipPath
                    key={slice.name}
                    id={`${clipPrefix}-clip-${territorialFlagSlug(slice.name)}`}
                  >
                    <path d={slice.path} />
                  </clipPath>
                ))}
              </defs>

              {/* Flag-filled pie wedges */}
              {slices.map((slice) => {
                const clipId = `${clipPrefix}-clip-${territorialFlagSlug(slice.name)}`;
                const isHovered = hovered === slice.name;
                return (
                  <g
                    key={slice.name}
                    onMouseEnter={() => setHovered(slice.name)}
                    onMouseLeave={() => setHovered(null)}
                    className="cursor-default transition-opacity"
                    style={{
                      opacity: hovered && !isHovered ? 0.75 : 1,
                    }}
                  >
                    <title>{`${slice.name}: ${slice.value} eventos (${slice.percent.toFixed(1)} %)`}</title>
                    <g clipPath={`url(#${clipId})`}>
                      <svg
                        x={slice.bbox.x}
                        y={slice.bbox.y}
                        width={slice.bbox.width}
                        height={slice.bbox.height}
                        viewBox="0 0 120 80"
                        preserveAspectRatio="xMidYMid slice"
                      >
                        {renderTerritorialFlagArtwork(slice.name)}
                      </svg>
                    </g>
                    <path
                      d={slice.path}
                      fill="none"
                      stroke="#0f172a"
                      strokeOpacity={isHovered ? 0.85 : 0.45}
                      strokeWidth={isHovered ? 2.5 : 1.75}
                    />
                  </g>
                );
              })}

              {/* High-contrast numeric badges rendered above all slices */}
              {slices.map((slice) => {
                const text = String(slice.value);
                const badgeW = Math.max(28, text.length * 9 + 14);
                const badgeH = 22;
                return (
                  <g key={`badge-${slice.name}`} pointerEvents="none">
                    <rect
                      x={slice.labelX - badgeW / 2}
                      y={slice.labelY - badgeH / 2}
                      width={badgeW}
                      height={badgeH}
                      rx={badgeH / 2}
                      fill="rgba(15, 23, 42, 0.88)"
                      stroke="#ffffff"
                      strokeWidth={1.5}
                    />
                    <text
                      x={slice.labelX}
                      y={slice.labelY}
                      fill="#ffffff"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={12.5}
                      fontWeight={700}
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {text}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>
      </div>
    </div>
  );
}
