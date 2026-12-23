"use client";

import { useId } from "react";
import {
  BarChart3,
  type LucideIcon,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface AppointmentChartPoint {
  key: string;
  label: string;
  value: number;
}

const CHART_WIDTH = 420;
const CHART_HEIGHT = 240;
const CHART_MARGIN = { top: 18, right: 12, bottom: 42, left: 38 };
const MAX_VISIBLE_POINTS = 12;

export function AppointmentTrendChart({
  title,
  description,
  icon: Icon = BarChart3,
  items,
  emptyMessage,
}: {
  title: string;
  description: string;
  icon?: LucideIcon;
  items: AppointmentChartPoint[];
  emptyMessage: string;
}) {
  const chartId = useId().replace(/:/g, "");
  const visibleItems = items.slice(-MAX_VISIBLE_POINTS);
  const plotWidth =
    CHART_WIDTH - CHART_MARGIN.left - CHART_MARGIN.right;
  const plotHeight =
    CHART_HEIGHT - CHART_MARGIN.top - CHART_MARGIN.bottom;
  const maxValue = visibleItems.reduce(
    (highest, item) => Math.max(highest, item.value),
    0,
  );
  const axisMax = Math.max(4, Math.ceil(maxValue / 4) * 4);
  const step = visibleItems.length > 0 ? plotWidth / visibleItems.length : 0;
  const barWidth = Math.min(24, step * 0.62);
  const labelIndexes = new Set(
    Array.from({ length: Math.min(5, visibleItems.length) }, (_, index) =>
      visibleItems.length <= 1
        ? 0
        : Math.round(
            (index * (visibleItems.length - 1)) /
              (Math.min(5, visibleItems.length) - 1),
          ),
    ),
  );

  return (
    <Card className="gap-0 shadow-xs">
      <CardHeader className="border-b">
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="size-4 text-teal-600" aria-hidden="true" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        {visibleItems.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center">
            <p className="text-sm font-medium text-slate-700">
              {emptyMessage}
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Statistics appear here after appointments are recorded.
            </p>
          </div>
        ) : (
          <>
            <svg
              viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
              className="h-auto w-full overflow-visible"
              role="img"
              aria-labelledby={`${chartId}-title ${chartId}-description`}
            >
              <title id={`${chartId}-title`}>{title}</title>
              <desc id={`${chartId}-description`}>
                {description}. Showing {visibleItems.length} periods, with a
                maximum of {maxValue} appointments.
              </desc>
              <defs>
                <linearGradient
                  id={`${chartId}-bar-gradient`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#0d9488" />
                  <stop offset="100%" stopColor="#5eead4" />
                </linearGradient>
              </defs>

              {[0, 1, 2, 3, 4].map((tick) => {
                const y =
                  CHART_MARGIN.top + (plotHeight * tick) / 4;
                const value = axisMax - (axisMax * tick) / 4;

                return (
                  <g key={tick}>
                    <line
                      x1={CHART_MARGIN.left}
                      x2={CHART_WIDTH - CHART_MARGIN.right}
                      y1={y}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray={tick === 4 ? undefined : "3 5"}
                    />
                    <text
                      x={CHART_MARGIN.left - 8}
                      y={y + 3}
                      textAnchor="end"
                      fill="#94a3b8"
                      fontSize="9"
                    >
                      {value}
                    </text>
                  </g>
                );
              })}

              {visibleItems.map((item, index) => {
                const barHeight = (item.value / axisMax) * plotHeight;
                const x =
                  CHART_MARGIN.left +
                  index * step +
                  (step - barWidth) / 2;
                const y = CHART_MARGIN.top + plotHeight - barHeight;

                return (
                  <g key={item.key}>
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={Math.max(barHeight, 0)}
                      rx="5"
                      fill={`url(#${chartId}-bar-gradient)`}
                    >
                      <title>{`${item.label}: ${item.value} appointments`}</title>
                    </rect>
                    {labelIndexes.has(index) && (
                      <text
                        x={x + barWidth / 2}
                        y={CHART_HEIGHT - 16}
                        textAnchor="middle"
                        fill="#64748b"
                        fontSize="9"
                      >
                        {item.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
            {items.length > visibleItems.length && (
              <p className="mt-1 text-center text-xs text-slate-500">
                Showing the {visibleItems.length} most recent periods
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
