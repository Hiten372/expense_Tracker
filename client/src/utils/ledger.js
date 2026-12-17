export const months = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(2024, i, 1)),
  ),
);
const wholeRupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const rupeesWithPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});
export const money = (cents) =>
  (cents % 100 ? rupeesWithPaise : wholeRupees).format(cents / 100);
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );
export const dateText = (date) =>
  new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(date));
export const types = {
  income: "Income",
  expense: "Expense",
  transfer: "Transfer",
};
export const categoryNames = {
  income: [
    "Salary",
    "Business income",
    "Interest income",
    "Freelance",
    "Other income",
  ],
  expense: [
    "Groceries",
    "Food and dining",
    "Transport",
    "Car loan",
    "Personal loan",
    "Housing",
    "Utilities",
    "Health",
    "Education",
    "Shopping",
    "Maintenance",
    "Gifts and donations",
    "Other expense",
  ],
  transfer: ["Bank transfer"],
};
export function summarize(entries) {
  return entries.reduce(
    (totals, item) => {
      totals[item.type] += item.cents;
      return totals;
    },
    { income: 0, expense: 0, transfer: 0 },
  );
}

export function averageLabel(cents, count) {
  return count ? "Avg " + money(cents / count) : "No transactions";
}

export function exportCsv(items, year) {
  const quote = (value) => {
    const text = String(value);
    const escaped =
      typeof value === "string" && /^[\s]*[=+@-]|^[\t\r\n]/.test(text)
        ? "'" + text
        : text;
    return '"' + escaped.replaceAll('"', '""') + '"';
  };
  const rows = [
    ["Date", "Description", "Category", "Type", "Amount (INR)"],
    ...items.map((item) => [
      item.date,
      item.description,
      item.category,
      item.type,
      item.cents / 100,
    ]),
  ];
  const url = URL.createObjectURL(
    new Blob(
      ["\ufeff", rows.map((row) => row.map(quote).join(",")).join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "ledger-" + year + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function shiftDate(date, range, step) {
  const [year, month, day] = date.split("-").map(Number);
  const next =
    range === "Daily"
      ? new Date(Date.UTC(year, month - 1, day + step))
      : range === "Monthly"
        ? new Date(Date.UTC(year, month - 1 + step, 1))
        : new Date(Date.UTC(year + step, month - 1, 1));
  return next.getUTCFullYear() >= 2000 && next.getUTCFullYear() <= 2099
    ? next.toISOString().slice(0, 10)
    : date;
}

export function periodLabel(date, range) {
  if (range === "Yearly") return date.slice(0, 4);
  const options =
    range === "Daily"
      ? { weekday: "short", day: "numeric", month: "short", year: "numeric" }
      : { month: "long", year: "numeric" };
  return new Intl.DateTimeFormat("en-IN", {
    ...options,
    timeZone: "UTC",
  }).format(new Date(date));
}
