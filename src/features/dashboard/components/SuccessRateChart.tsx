"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TARGET_SUCCESS_RATE as TARGET, type MonthlyPoint } from "../badges";
import { formatPercent, formatRupiah } from "../format";
import { ChartCard } from "./ChartCard";
import { makeMonthBarShape } from "./MonthBarShape";

// Bars inside the date range: green when the target is met, blue otherwise. Outside the range: muted.
const rateBar = makeMonthBarShape((p) => {
  if (!p.inRange) return "var(--color-bar-muted)";
  return (p.successRate ?? 0) >= TARGET ? "var(--color-success)" : "var(--color-blue-600)";
});

export function SuccessRateChart({ data }: { data: MonthlyPoint[] }) {
  return (
    <ChartCard
      title="Payment success rate"
      subtitle={`Collected ÷ expected · target ${TARGET}%`}
      isEmpty={data.every((p) => p.expected === 0)}
    >
      <div role="img" aria-label={`Bar chart of collected ÷ expected per month, with a ${TARGET} percent target`}>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} margin={{ top: 22, right: 8, bottom: 0, left: 8 }}>
            <CartesianGrid vertical={false} stroke="var(--color-line)" />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={{ stroke: "var(--color-line)" }}
              tick={{ fontSize: 12, fill: "var(--color-slate)" }}
            />
            <YAxis hide domain={[0, 100]} />
            <ReferenceLine y={TARGET} stroke="var(--color-warning)" strokeDasharray="4 4" />
            <Tooltip
              cursor={{ fill: "var(--color-blue-50)" }}
              formatter={(value, _name, item) => {
                const point = item.payload as MonthlyPoint;
                return [
                  formatPercent(Number(value)),
                  `${formatRupiah(point.revenue)} of ${formatRupiah(point.expected)} expected`,
                ];
              }}
            />
            <Bar dataKey="successRate" shape={rateBar} maxBarSize={48} isAnimationActive={false}>
              <LabelList
                dataKey="successRate"
                position="top"
                formatter={(value) => (value == null ? "" : formatPercent(Number(value)))}
                style={{ fontSize: 11, fontWeight: 700, fill: "var(--color-ink)" }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
