// Export of the Reports page as an Excel (.xlsx) or PDF file. Runs in the browser; the libraries
// are loaded only when an export button is clicked, so they do not slow the page down.
//
// The file holds every report for the selected date range (monthly reports are cut to the chosen
// months; category reports such as clubs and plan types are snapshots), plus the full club table.

import { rangeLabel } from "@/components/ui/MonthRangePicker";
import type { DateRange } from "@/features/dashboard/types";
import { filterReportByRange, formatReportValue, isMonthly, monthKeyFromLabel } from "./data";
import type { ClubPerformanceRow, ReportDefinition } from "./types";

export type ReportsExportInput = {
  reports: ReportDefinition[];
  clubPerformance: ClubPerformanceRow[];
  /** The date range selected on the page (whole months). */
  range: DateRange;
  /** The date the file is made, YYYY-MM-DD (today in Jakarta, from the server). */
  generatedOn: string;
};

export type ExportFile = { filename: string; blob: Blob };

type MonthlyRow = { name: string; unit: string; suffix: string; byMonth: Map<string, number> };
type CategoryTable = { name: string; unit: string; suffix: string; items: { label: string; value: number }[] };

/** The same content for both file types. */
type ExportModel = {
  /** "Jul 2026 to Dec 2026" (plain words, so every PDF font prints it). */
  periodText: string;
  fileBase: string;
  generatedOn: string;
  monthColumns: { key: string; label: string }[];
  monthlyRows: MonthlyRow[];
  categories: CategoryTable[];
  clubs: ClubPerformanceRow[];
  notes: { name: string; note: string }[];
};

function buildModel({ reports, clubPerformance, range, generatedOn }: ReportsExportInput): ExportModel {
  const from = range.from.slice(0, 7);
  const to = range.to.slice(0, 7);

  const columns = new Map<string, string>(); // month key -> label
  const monthlyRows: MonthlyRow[] = [];
  const categories: CategoryTable[] = [];
  const notes: { name: string; note: string }[] = [];

  for (const base of reports) {
    if (base.note) notes.push({ name: base.name, note: base.note });
    // Decide on the full report: a range with no months would otherwise look like a category.
    const monthly = isMonthly(base);
    const report = filterReportByRange(base, range);

    if (monthly) {
      const byMonth = new Map<string, number>();
      report.labels.forEach((label, index) => {
        const key = monthKeyFromLabel(label);
        if (key === null) return;
        columns.set(key, label);
        byMonth.set(key, report.values[index] ?? 0);
      });
      monthlyRows.push({ name: base.name, unit: base.unit, suffix: base.suffix, byMonth });
    } else {
      categories.push({
        name: base.name,
        unit: base.unit,
        suffix: base.suffix,
        items: base.labels.map((label, index) => ({ label, value: base.values[index] ?? 0 })),
      });
    }
  }

  return {
    periodText: rangeLabel({ from, to }).replace(" – ", " to "),
    fileBase: from === to ? `autopay-reports_${from}` : `autopay-reports_${from}_to_${to}`,
    generatedOn,
    monthColumns: [...columns]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, label]) => ({ key, label })),
    monthlyRows,
    categories,
    clubs: clubPerformance,
    notes,
  };
}

// ----- Excel -----

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Excel sheet names: at most 31 characters, no \ / ? * [ ] :, and unique ignoring case. */
function sheetName(name: string, used: Set<string>): string {
  const base = name.replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 31) || "Sheet";
  let candidate = base;
  let n = 2;
  while (used.has(candidate.toLowerCase())) {
    const tail = ` ${n++}`;
    candidate = base.slice(0, 31 - tail.length) + tail;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

function numberFormat(suffix: string, values: number[]): string {
  if (suffix) return `0.0"${suffix}"`;
  return values.every(Number.isInteger) ? "#,##0" : "#,##0.0";
}

export async function exportReportsXlsx(input: ReportsExportInput): Promise<ExportFile> {
  const model = buildModel(input);

  const mod = (await import("exceljs")) as typeof import("exceljs") & { default?: typeof import("exceljs") };
  const { Workbook } = mod.default ?? mod;
  const workbook = new Workbook();
  workbook.creator = "FTL Monthly AutoPay";
  workbook.created = new Date();

  const headerFill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8EEF9" } } as const;
  const styleHeader = (row: import("exceljs").Row) => {
    row.font = { bold: true };
    row.eachCell((cell) => {
      cell.fill = headerFill;
    });
  };

  const used = new Set<string>(["monthly", "club details"]);

  // Sheet 1: every monthly report side by side, one column per month.
  const monthly = workbook.addWorksheet("Monthly");
  monthly.addRow(["Reports & Analytics"]).font = { bold: true, size: 14 };
  monthly.addRow([`Period: ${model.periodText}`]);
  monthly.addRow([`Generated: ${model.generatedOn}`]);
  monthly.addRow([]);
  styleHeader(monthly.addRow(["Report", "Unit", ...model.monthColumns.map((c) => c.label)]));
  for (const row of model.monthlyRows) {
    const values = model.monthColumns.map((c) => row.byMonth.get(c.key) ?? null);
    const excelRow = monthly.addRow([row.name, row.unit, ...values]);
    const format = numberFormat(row.suffix, [...row.byMonth.values()]);
    model.monthColumns.forEach((_, index) => {
      excelRow.getCell(3 + index).numFmt = format;
    });
  }
  monthly.getColumn(1).width = 32;
  monthly.getColumn(2).width = 44;
  model.monthColumns.forEach((_, index) => {
    monthly.getColumn(3 + index).width = 12;
  });
  monthly.views = [{ state: "frozen", ySplit: 5 }];

  // One sheet per category report (plan types, clubs).
  for (const table of model.categories) {
    const sheet = workbook.addWorksheet(sheetName(table.name, used));
    sheet.addRow([table.name]).font = { bold: true, size: 14 };
    sheet.addRow([table.unit]);
    sheet.addRow([]);
    styleHeader(sheet.addRow(["Item", "Value"]));
    const format = numberFormat(table.suffix, table.items.map((item) => item.value));
    for (const item of table.items) {
      const excelRow = sheet.addRow([item.label, item.value]);
      excelRow.getCell(2).numFmt = format;
    }
    sheet.getColumn(1).width = 34;
    sheet.getColumn(2).width = 14;
    sheet.views = [{ state: "frozen", ySplit: 4 }];
  }

  // The full club table.
  const clubs = workbook.addWorksheet("Club details");
  styleHeader(clubs.addRow(["Club", "Active", "MRR", "Success", "Recovery", "Cancellation"]));
  for (const club of model.clubs) {
    const active = Number(club.active);
    clubs.addRow([
      club.club,
      Number.isFinite(active) ? active : club.active,
      club.mrr,
      club.success,
      club.recovery,
      club.cancellation,
    ]);
  }
  clubs.getColumn(1).width = 30;
  for (let column = 2; column <= 6; column++) {
    clubs.getColumn(column).width = 16;
    clubs.getColumn(column).alignment = { horizontal: "right" };
  }
  clubs.views = [{ state: "frozen", ySplit: 1 }];

  const buffer = await workbook.xlsx.writeBuffer();
  return { filename: `${model.fileBase}.xlsx`, blob: new Blob([buffer], { type: XLSX_TYPE }) };
}

// ----- PDF -----

export async function exportReportsPdf(input: ReportsExportInput): Promise<ExportFile> {
  const model = buildModel(input);

  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const left = 40;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const top = 44;
  let y = top;

  const dark: [number, number, number] = [11, 31, 68];
  const muted: [number, number, number] = [100, 116, 139];
  const lastTableEnd = () => (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...dark);
  doc.text("Reports & Analytics", left, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...muted);
  doc.text(`FTL Monthly AutoPay  |  Period: ${model.periodText}  |  Generated: ${model.generatedOn}`, left, y + 16);
  y += 42;

  /** A heading, an optional caption, then a table. The next section starts below the table. */
  function section(title: string, caption: string, table: Parameters<typeof autoTable>[1]) {
    if (y > pageHeight - 130) {
      doc.addPage();
      y = top;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...dark);
    doc.text(title, left, y);
    if (caption) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...muted);
      doc.text(caption, left, y + 13);
    }
    autoTable(doc, {
      startY: y + (caption ? 22 : 12),
      margin: { left, right: left },
      styles: { fontSize: 9, cellPadding: 5, textColor: dark },
      headStyles: { fillColor: [37, 99, 235], textColor: 255 },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      ...table,
    });
    y = lastTableEnd() + 28;
  }

  // Monthly reports side by side.
  if (model.monthlyRows.length > 0) {
    const monthStyles: Record<number, { halign: "right" }> = {};
    model.monthColumns.forEach((_, index) => {
      monthStyles[2 + index] = { halign: "right" };
    });
    section("Monthly figures", "", {
      head: [["Report", "Unit", ...model.monthColumns.map((c) => c.label)]],
      body: model.monthlyRows.map((row) => [
        row.name,
        row.unit,
        ...model.monthColumns.map((c) => {
          const value = row.byMonth.get(c.key);
          return value === undefined ? "-" : formatReportValue(value, row.suffix);
        }),
      ]),
      columnStyles: { 0: { cellWidth: 150 }, 1: { cellWidth: 170 }, ...monthStyles },
    });
  }

  // Category reports (plan types, clubs).
  for (const table of model.categories) {
    section(table.name, table.unit, {
      head: [["Item", "Value"]],
      body: table.items.map((item) => [item.label, formatReportValue(item.value, table.suffix)]),
      tableWidth: 320,
      columnStyles: { 1: { halign: "right" } },
    });
  }

  // Every club.
  section("Club details", "Current snapshot, every club", {
    head: [["Club", "Active", "MRR", "Success", "Recovery", "Cancellation"]],
    body: model.clubs.map((club) => [club.club, club.active, club.mrr, club.success, club.recovery, club.cancellation]),
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right" },
    },
  });

  // Notes from the API (for example "Estimated from the current plan status").
  if (model.notes.length > 0) {
    if (y > pageHeight - 100) {
      doc.addPage();
      y = top;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...dark);
    doc.text("Notes", left, y);
    y += 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...muted);
    for (const { name, note } of model.notes) {
      for (const line of doc.splitTextToSize(`${name}: ${note}`, pageWidth - left * 2) as string[]) {
        if (y > pageHeight - 40) {
          doc.addPage();
          y = top;
        }
        doc.text(line, left, y);
        y += 12;
      }
    }
  }

  // Page numbers.
  const pages = doc.getNumberOfPages();
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...muted);
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.text(`Page ${page} of ${pages}`, pageWidth - left, pageHeight - 20, { align: "right" });
  }

  return { filename: `${model.fileBase}.pdf`, blob: doc.output("blob") };
}
