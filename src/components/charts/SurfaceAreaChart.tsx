"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type LabelProps,
} from "recharts";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { formatAxisValue } from "@/lib/optimization/format";
import type { ShapeId } from "@/types/optimization";

export interface ChartDatum {
  shape: ShapeId;
  name: string;
  fullName: string;
  area: number;
  areaLabel: string;
  isWinner: boolean;
}

interface SurfaceAreaChartProps {
  data: ChartDatum[];
  ariaLabel: string;
}

const GRADIENTS: Record<ShapeId, { id: string; top: string; bottom: string }> = {
  cube: { id: "bar-cube", top: "#A7D2F4", bottom: "#D7EDFF" },
  cylinder: { id: "bar-cylinder", top: "#C2E2FB", bottom: "#EDF7FF" },
  sphere: { id: "bar-sphere", top: "#F0BDD8", bottom: "#FBE3F0" },
};

const SWATCHES: Record<ShapeId, string> = {
  cube: "#A7D2F4",
  cylinder: "#B9DEFA",
  sphere: "#F0BDD8",
};

export function SurfaceAreaChart({ data, ariaLabel }: SurfaceAreaChartProps) {
  const reducedMotion = usePrefersReducedMotion();

  const renderBarLabel = (props: LabelProps) => {
    const index = typeof props.index === "number" ? props.index : 0;
    const datum = data[index];
    if (!datum) return null;

    const x = Number(props.x ?? 0);
    const y = Number(props.y ?? 0);
    const width = Number(props.width ?? 0);
    const centerX = x + width / 2;

    return (
      <g>
        {datum.isWinner ? (
          <>
            <rect
              x={centerX - 21}
              y={y - 34}
              width={42}
              height={18}
              rx={9}
              fill="#FFE2C9"
            />
            <text
              x={centerX}
              y={y - 21.5}
              textAnchor="middle"
              fontSize={10}
              fontWeight={700}
              letterSpacing="0.06em"
              fill="#7A4418"
            >
              BEST
            </text>
          </>
        ) : null}
        <text
          x={centerX}
          y={datum.isWinner ? y - 9 : y - 9}
          textAnchor="middle"
          fontSize={12.5}
          fontWeight={700}
          fill="#20324A"
        >
          {datum.areaLabel}
        </text>
      </g>
    );
  };

  return (
    <div className="chart-area" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart
          data={data}
          margin={{ top: 44, right: 8, left: -6, bottom: 4 }}
          barCategoryGap="22%"
        >
          <defs>
            {(Object.keys(GRADIENTS) as ShapeId[]).map((shape) => (
              <linearGradient
                key={shape}
                id={GRADIENTS[shape].id}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={GRADIENTS[shape].top} />
                <stop offset="100%" stopColor={GRADIENTS[shape].bottom} />
              </linearGradient>
            ))}
          </defs>

          <CartesianGrid
            vertical={false}
            stroke="#E4EEF7"
            strokeDasharray="4 6"
          />
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={{ stroke: "#D8E5F1" }}
            tickMargin={10}
            tick={{ fill: "#485B70", fontSize: 12.5, fontWeight: 600 }}
            interval={0}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={58}
            tickMargin={6}
            tickFormatter={(value: number) => formatAxisValue(value)}
            tick={{ fill: "#586779", fontSize: 11.5 }}
            domain={[0, (dataMax: number) => dataMax * 1.16]}
          />
          <Tooltip
            cursor={{ fill: "rgba(215, 237, 255, 0.34)", radius: 10 }}
            wrapperStyle={{ outline: "none" }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const datum = payload[0]?.payload as ChartDatum | undefined;
              if (!datum) return null;
              return (
                <div className="chart-tooltip">
                  <div className="chart-tooltip-head">
                    <span
                      className="chart-tooltip-dot"
                      style={{ background: SWATCHES[datum.shape] }}
                      aria-hidden="true"
                    />
                    <span className="chart-tooltip-name">{datum.fullName}</span>
                    {datum.isWinner ? (
                      <span className="chart-tooltip-best">Best</span>
                    ) : null}
                  </div>
                  <p className="chart-tooltip-value">{datum.areaLabel}</p>
                  <p className="chart-tooltip-label">Minimum surface area</p>
                </div>
              );
            }}
          />
          <Bar
            dataKey="area"
            radius={[12, 12, 4, 4]}
            maxBarSize={82}
            isAnimationActive={!reducedMotion}
            animationDuration={650}
            animationEasing="ease-out"
          >
            {data.map((datum) => (
              <Cell key={datum.shape} fill={`url(#${GRADIENTS[datum.shape].id})`} />
            ))}
            <LabelList dataKey="area" content={renderBarLabel} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
