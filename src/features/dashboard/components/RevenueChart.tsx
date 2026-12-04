"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { MonthlyPoint } from "../badges";
import { formatMillions } from "../format";
import { ChartCard } from "./ChartCard";
import { makeMonthBarShape } from "./MonthBarShape";

const revenueBar = makeMonthBarShape((p) => (p.inRange ? "var(--color-blue-600)" : "var(--color-bar-muted)"));

export function RevenueChart({ data }: { data: MonthlyPoint[] }) {
  const first = data[0];
  const last = data[data.length - 1];

  return (
    <ChartCard
      title="Collected revenue"
      subtitle={`Rp million · ${first.month} – ${last.month} ${last.monthKey.slice(0, 4)}`}
      isEmpty={data.every((p) => p.expected === 0)}
    >
      <div role="img" aria-label="Bar chart of collected revenue per month, in Rp million">
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} margin={{ top: 22, right: 8, bottom: 0, left: 8 }}>
            <CartesianGrid vertical={false} stroke="var(--color-line)" />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={{ stroke: "var(--color-line)" }}
              tick={{ fontSize: 12, fill: "var(--color-slate)" }}
            />
            <YAxis hide domain={[0, (dataMax: number) => dataMax * 1.1]} />
            <Tooltip
              cursor={{ fill: "var(--color-blue-50)" }}
              formatter={(value) => [`Rp${formatMillions(Number(value))} million`, "Collected"]}
            />
            <Bar dataKey="revenue" shape={revenueBar} maxBarSize={48} isAnimationActive={false}>
              <LabelList
                dataKey="revenue"
                position="top"
                formatter={(value) => formatMillions(Number(value))}
                style={{ fontSize: 11, fontWeight: 700, fill: "var(--color-ink)" }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
