/** One selectable report in the left nav. */
export type ReportDefinition = {
  id: string;
  name: string;
  /** Subtitle under the report title (unit / what the series means). */
  unit: string;
  /** X-axis labels (months or categories). */
  labels: string[];
  /** Raw values matching labels. */
  values: number[];
  /** Appended to formatted values, e.g. "%". Empty for counts / Rp million. */
  suffix: string;
  /** Optional footnote under the chart. */
  note: string;
};

export type ClubPerformanceRow = {
  club: string;
  active: string;
  mrr: string;
  success: string;
  recovery: string;
  cancellation: string;
};

export type ReportBar = {
  label: string;
  display: string;
  /** CSS height, e.g. "170px". */
  height: string;
};
