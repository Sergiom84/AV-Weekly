import { useId, useMemo } from "react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { DeckPage, InformeMonthlyDataset } from "@shared/informe";
import {
  DEFAULT_TERRITORIALES_DATA,
  TERRITORIOS_LABELS,
} from "@shared/informe";
import EditableText from "@/components/deck/EditableText";
import SlideHeading from "@/components/deck/SlideHeading";
import { usePresentationAnimation } from "@/contexts/PresentationAnimationContext";
import {
  TerritorialFlagDefs,
  TerritorialFlagSwatch,
  territorialFlagPatternId,
} from "./territorialFlags";

interface TerritorialEventsPageProps {
  page: DeckPage;
  monthly: InformeMonthlyDataset;
  editing: boolean;
  onChange: (patch: Partial<DeckPage>) => void;
}

interface CustomPieLabelProps {
  cx?: number;
  cy?: number;
  midAngle?: number;
  innerRadius?: number;
  outerRadius?: number;
  value?: number;
  percent?: number;
}

const RADIAN = Math.PI / 180;

function renderValueBadge({
  cx = 0,
  cy = 0,
  midAngle = 0,
  innerRadius = 0,
  outerRadius = 0,
  value = 0,
  percent = 0,
}: CustomPieLabelProps) {
  if (value <= 0) return null;
  // Thin slices place their badge closer to the rim so neighboring badges don't collide.
  const factor = percent < 0.08 ? 0.76 : 0.62;
  const radius = innerRadius + (outerRadius - innerRadius) * factor;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  const text = String(value);
  const badgeW = Math.max(22, text.length * 8 + 10);
  const badgeH = 18;

  return (
    <g pointerEvents="none">
      <rect
        x={x - badgeW / 2}
        y={y - badgeH / 2}
        width={badgeW}
        height={badgeH}
        rx={badgeH / 2}
        fill="rgba(15, 23, 42, 0.86)"
        stroke="#ffffff"
        strokeWidth={1.25}
      />
      <text
        x={x}
        y={y}
        fill="#ffffff"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={11}
        fontWeight={700}
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {text}
      </text>
    </g>
  );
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
  const animate = usePresentationAnimation();
  const rawUid = useId();
  const flagPrefix = rawUid.replace(/[^a-zA-Z0-9_-]/g, "");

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

  const bodyText =
    page.text.body ||
    territorialesData.resumen ||
    DEFAULT_TERRITORIALES_DATA.resumen;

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
        {/* Left Column: Full Eventos Extr. table + Actuaciones destacadas */}
        <section
          aria-label="Tabla mensual de eventos extraordinarios por territorial"
          className="col-span-7 flex min-h-0 flex-col gap-[1cqi]"
        >
          <div className="flex min-h-0 flex-col rounded-lg border border-border/60 bg-card/40 p-[1cqi] shadow-sm">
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

          {/* Compact editable summary under the table */}
          <div className="flex min-h-0 flex-1 flex-col rounded-lg border border-border/60 bg-card/40 p-[1cqi] shadow-sm">
            <div className="mb-[0.35cqi] border-b border-border/40 pb-[0.25cqi]">
              <span className="font-mono text-[0.95cqi] uppercase tracking-wider text-muted-foreground">
                Actuaciones destacadas
              </span>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden font-mono text-[0.92cqi] leading-snug text-foreground">
              {editing ? (
                <EditableText
                  value={bodyText}
                  ariaLabel="Resumen mensual de actuaciones destacadas"
                  editing={editing}
                  onChange={setSlot("body")}
                  multiline
                  className="h-full w-full rounded border border-border/80 bg-background/80 p-1.5 font-mono text-[0.92cqi]"
                />
              ) : (
                <div className="whitespace-pre-line">{bodyText}</div>
              )}
            </div>
          </div>
        </section>

        {/* Right Column: Pie Chart with Community Flags + Mini-Flag Legend */}
        <section
          aria-label="Gráfico de distribución por territoriales"
          className="col-span-5 flex min-h-0 flex-col rounded-lg border border-border/60 bg-card/40 p-[1.2cqi] shadow-sm"
        >
          <div className="mb-[0.4cqi] flex items-center justify-between">
            <span className="font-mono text-[1.05cqi] uppercase tracking-wider text-muted-foreground">
              Distribución territorial
            </span>
            <span className="font-mono text-[1.05cqi] font-semibold tabular-nums text-foreground">
              {totalEventos} eventos
            </span>
          </div>

          <div className="relative min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
                <TerritorialFlagDefs
                  prefix={flagPrefix}
                  territories={TERRITORIOS_LABELS}
                />
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  startAngle={90}
                  endAngle={-270}
                  innerRadius="0%"
                  outerRadius="88%"
                  dataKey="value"
                  nameKey="name"
                  labelLine={false}
                  label={renderValueBadge}
                  isAnimationActive={animate}
                  stroke="#0f172a"
                  strokeOpacity={0.35}
                  strokeWidth={1.5}
                >
                  {pieData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={`url(#${territorialFlagPatternId(flagPrefix, entry.name)})`}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: number, name: string) => [
                    `${val} eventos (${((val / (totalEventos || 1)) * 100).toFixed(1)} %)`,
                    name,
                  ]}
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    color: "var(--popover-foreground)",
                    borderColor: "var(--border)",
                    borderRadius: "6px",
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.85rem",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend with mini-flags */}
          <div className="mt-[0.6cqi] grid shrink-0 grid-cols-2 gap-x-[1cqi] gap-y-[0.45cqi] border-t border-border/50 pt-[0.6cqi] font-mono text-[0.95cqi] tabular-nums">
            {pieData.map((entry) => {
              const pct = ((entry.value / (totalEventos || 1)) * 100).toFixed(0);
              return (
                <div
                  key={entry.name}
                  className="flex items-center justify-between gap-[0.5cqi]"
                >
                  <span className="flex min-w-0 items-center gap-[0.5cqi]">
                    <TerritorialFlagSwatch territory={entry.name} />
                    <span className="text-foreground">{entry.name}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-foreground">
                    {entry.value}{" "}
                    <span className="font-normal text-muted-foreground">
                      ({pct}%)
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
