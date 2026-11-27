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
import { formatPercent } from "../format";
import type { MonthlyPoint } from "../trends";
import { ChartCard } from "./ChartCard";
import { makeMonthBarShape } from "./MonthBarShape";

const TARGET = 95;

// Bars inside the date range: green when the target is met, blue otherwise. Outside the range: muted.
const rateBar = makeMonthBarShape((p) => {
  if (!p.inRange) return "var(--color-bar-muted)";
  return (p.firstAttemptRate ?? 0) >= TARGET ? "var(--color-success)" : "var(--color-blue-600)";
});

export function SuccessRateChart({ data }: { data: MonthlyPoint[] }) {
  return (
    <ChartCard
      title="Payment success rate"
      subtitle={`First attempt · target ${TARGET}%`}
      isEmpty={data.every((p) => p.chargeCount === 0)}
    >
      <div role="img" aria-label="Bar chart of first-attempt payment success rate per month, with a 95 percent target">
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
              formatter={(value, _name, item) => [
                formatPercent(Number(value)),
                `First-attempt success (${(item.payload as MonthlyPoint).chargeCount} charges)`,
              ]}
              labelFormatter={(label) => `${label} 2027`}
            />
            <Bar dataKey="firstAttemptRate" shape={rateBar} maxBarSize={48} isAnimationActive={false}>
              <LabelList
                dataKey="firstAttemptRate"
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
