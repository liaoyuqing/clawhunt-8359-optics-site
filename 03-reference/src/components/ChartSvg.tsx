import { WAVELENGTHS } from "@/lib/optics";

export interface ChartSeries {
  slug: string;
  name: string;
  color: string;
  values: number[];
}

interface ChartSvgProps {
  series: ChartSeries[];
  variant?: "dark" | "light";
  ariaLabel?: string;
}

const VB_W = 720;
const VB_H = 400;
const PLOT_LEFT = 52;
const PLOT_TOP = 16;
const PLOT_W = 656;
const PLOT_H = 320;
const X_TICKS = [300, 450, 600, 750, 900, 1050, 1200];
const Y_TICKS = [0, 0.25, 0.5, 0.75, 1];

/**
 * 纯展示型 SVG 曲线图：无 hooks、无副作用，可同时用于服务端组件与客户端组件。
 * 数据点与 300–1200 nm / 5 nm 网格一一对应（181 点）。
 */
export function ChartSvg({ series, variant = "dark", ariaLabel }: ChartSvgProps) {
  const dark = variant === "dark";
  const grid = dark ? "#24434a" : "rgba(11, 27, 31, 0.14)";
  const tick = dark ? "#a9bcb7" : "#4f5c5b";
  const label = ariaLabel ?? series.map((s) => s.name).join("、") + " 的理论透过率曲线";

  const xOf = (wl: number) => PLOT_LEFT + ((wl - 300) / 900) * PLOT_W;
  const yOf = (t: number) => PLOT_TOP + (1 - Math.max(0, Math.min(1, t))) * PLOT_H;

  return (
    <div className="chart" data-testid="chart" data-series-count={series.length}>
      <svg viewBox={`0 0 ${VB_W} ${VB_H}`} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
        <title>{label}</title>
        <g data-testid="chart-grid" aria-hidden="true">
          {Y_TICKS.map((frac) => {
            const y = yOf(frac);
            return (
              <line
                key={"gy-" + frac}
                x1={PLOT_LEFT}
                x2={PLOT_LEFT + PLOT_W}
                y1={y}
                y2={y}
                stroke={grid}
                strokeWidth={1}
                strokeDasharray={frac === 0 || frac === 1 ? undefined : "3 4"}
              />
            );
          })}
          {X_TICKS.map((wl) => {
            const x = xOf(wl);
            return (
              <line
                key={"gx-" + wl}
                x1={x}
                x2={x}
                y1={PLOT_TOP}
                y2={PLOT_TOP + PLOT_H}
                stroke={grid}
                strokeWidth={1}
                strokeDasharray={wl === 300 || wl === 1200 ? undefined : "3 4"}
              />
            );
          })}
        </g>
        <g data-testid="y-axis" fontFamily="ui-monospace, Consolas, monospace" fontSize={11} fill={tick}>
          {Y_TICKS.map((frac) => (
            <text key={"ty-" + frac} x={PLOT_LEFT - 8} y={yOf(frac) + 4} textAnchor="end">
              {Math.round(frac * 100) + (frac === 1 ? "%" : "")}
            </text>
          ))}
        </g>
        <g data-testid="x-axis" fontFamily="ui-monospace, Consolas, monospace" fontSize={11} fill={tick}>
          {X_TICKS.map((wl) => (
            <text key={"tx-" + wl} x={xOf(wl)} y={PLOT_TOP + PLOT_H + 26} textAnchor="middle">
              {wl}
            </text>
          ))}
          <text x={PLOT_LEFT + PLOT_W} y={PLOT_TOP + PLOT_H + 44} textAnchor="end" fontSize={10}>
            波长 / nm
          </text>
        </g>
        <g data-testid="chart-lines">
          {series.map((s) => {
            const points = s.values
              .map((v, i) => `${xOf(WAVELENGTHS[i]).toFixed(1)},${yOf(v).toFixed(1)}`)
              .join(" ");
            return (
              <polyline
                key={s.slug}
                data-series={s.slug}
                points={points}
                fill="none"
                stroke={s.color}
                strokeWidth={2.4}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
}
