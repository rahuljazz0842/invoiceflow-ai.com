import { downloadFile } from "./documents";
import { toCSV } from "./utils/csv";

export function exportCsv(kind, records) {
  const rows = records.map(row => Object.fromEntries(Object.entries(row).map(([key, value]) => [
    key, typeof value === "string" && /^[\t\r\n ]*[=+@-]/.test(value) ? "'" + value : value,
  ])));
  downloadFile(new File([toCSV(rows)], kind + ".csv", { type: "text/csv;charset=utf-8" }));
}
