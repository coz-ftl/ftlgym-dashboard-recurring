"use client";

import { Rectangle, type BarShapeProps } from "recharts";
import type { MonthlyPoint } from "../trends";

/**
 * Builds a bar shape whose color depends on the month's data
 * (Recharts' recommended replacement for the deprecated <Cell>).
 */
export function makeMonthBarShape(getFill: (point: MonthlyPoint) => string) {
  return function MonthBarShape(props: BarShapeProps) {
    const point = props.payload as MonthlyPoint;
    return <Rectangle {...props} fill={getFill(point)} radius={[6, 6, 0, 0]} />;
  };
}
