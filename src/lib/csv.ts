// Small helpers for building CSV files, shared by every "Export" button.

/** Quotes a CSV cell when needed, and defuses text that a spreadsheet would run as a formula. */
export function csvCell(value: string | number): string {
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Turns rows of cells into CSV text (one line per row). */
export function toCsv(lines: (string | number)[][]): string {
  return lines.map((line) => line.map(csvCell).join(",")).join("\r\n");
}

/** "Kelapa Gading" -> "kelapa-gading", for file names. */
export function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
