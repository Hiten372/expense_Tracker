const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
});
const money = (value) => currency.format(value / 100);
const sum = (rows) => rows.reduce((total, row) => total + row.cents, 0);
const pct = (value, base) => Math.round((value / base) * 1000) / 10;
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return (sorted[mid] + sorted[sorted.length - 1 - mid]) / 2;
};
const iso = (year, month, day) =>
  new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
const dayOf = (date) => Number(date.slice(-2));
const discretionary =
  /\b(shopping|entertainment|dining|food delivery|takeout|restaurants?|coffee|movies|gaming|streaming|leisure)\b/i;

export function periodFor(month, today) {
  const [year, number] = month.split("-").map(Number);
  const last = iso(year, number, 0);
  const partial = today.startsWith(month) && today < last;
  const end = partial ? today : last;
  const previousLast = iso(year, number - 1, 0);
  const days = partial
    ? Math.min(dayOf(end), dayOf(previousLast))
    : dayOf(previousLast);
  return {
    month,
    today,
    start: month + "-01",
    end,
    partial,
    length: dayOf(last),
    history: iso(year, number - 7, 1),
    previous: iso(year, number - 2, 1),
    previousEnd: iso(year, number - 2, days),
    comparableEnd: partial ? iso(year, number - 1, days) : end,
    priorMonth: iso(year, number - 3, 1).slice(0, 7),
  };
}

function group(rows, key) {
  const groups = new Map();
  for (const row of rows) {
    const name = key(row);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(row);
  }
  return groups;
}

export function calculateInsights(entries, p) {
  if (p.start > p.today) return [];
  const rows = entries.filter(
    (r) =>
      !r.fundId &&
      ["income", "expense"].includes(r.type) &&
      r.date >= p.history &&
      r.date <= p.end,
  );
  const current = rows.filter((r) => r.date >= p.start);
  if (!current.length) return [];
  const expenses = current.filter((r) => r.type === "expense");
  const purchases = expenses.filter((r) => r.cents > 0);
  const income = sum(current.filter((r) => r.type === "income"));
  const total = sum(expenses);
  const categories = group(expenses, (r) => r.category);
  const spending = [...categories]
    .map(([name, items]) => [name, sum(items)])
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
  const insights = [];
  function add(
    type,
    title,
    description,
    priority,
    severity,
    {
      category = null,
      amount = null,
      percentage = null,
      highlight,
      compare = false,
      filter = "expense",
      purchase,
      from = p.start,
      through = compare ? p.comparableEnd : p.end,
    } = {},
  ) {
    const period = { from, through };
    if (compare)
      Object.assign(period, {
        previous: p.previous,
        previousEnd: p.previousEnd,
      });
    insights.push({
      id: [p.month || p.start, type, category].join(":"),
      type,
      title,
      description,
      priority,
      severity,
      amount,
      percentage,
      category,
      period,
      action: { type: filter, category, purchase, ...period },
      highlight:
        highlight ?? (percentage !== null ? percentage + "%" : money(amount)),
    });
  }

  const history = rows.filter(
    (r) => r.date < p.start && r.type === "expense" && r.cents > 0,
  );
  const past = group(history, (r) => r.category);
  for (const [category, items] of categories) {
    const sample = (past.get(category) || []).map((r) => r.cents);
    if (sample.length < 5) continue;
    const typical = median(sample);
    const deviation = median(sample.map((x) => Math.abs(x - typical)));
    const largest = items.reduce((a, b) => (a.cents > b.cents ? a : b));
    if (
      largest.cents >= 2 * typical &&
      largest.cents > typical + 3 * 1.4826 * deviation
    ) {
      add(
        "unusual",
        "Unusual purchase",
        category +
          " on " +
          largest.date +
          " was " +
          (largest.cents / typical).toFixed(1) +
          "× your historical median of " +
          money(typical) +
          ".",
        1,
        "critical",
        {
          category,
          amount: largest.cents,
          from: largest.date,
          through: largest.date,
        },
      );
    }
  }

  const previous = !p.month
    ? []
    : rows.filter((r) => r.date >= p.previous && r.date <= p.previousEnd);
  const matched = !p.month
    ? []
    : current.filter((r) => r.date <= p.comparableEnd);
  const oldExpenses = previous.filter((r) => r.type === "expense");
  const newExpenses = matched.filter((r) => r.type === "expense");
  const oldGroups = group(oldExpenses, (r) => r.category);
  const newGroups = group(newExpenses, (r) => r.category);
  const soleCategory =
    oldGroups.size === 1 &&
    newGroups.size === 1 &&
    newGroups.has(oldGroups.keys().next().value);
  function compareSpend(category, before, after) {
    if (before <= 0 || after < 0 || before === after) return;
    const change = pct(after - before, before);
    if (!change) return;
    const up = change > 0;
    const significant = change >= 20;
    add(
      category ? "category" : "spending",
      up ? "Spending increased" : "Spending decreased",
      (category ||
        (soleCategory
          ? "Total spending on " + newGroups.keys().next().value
          : "Total expenses")) +
        " went from " +
        money(before) +
        " to " +
        money(after) +
        ".",
      significant ? 2 : up ? 4 : 5,
      significant ? "critical" : up ? "info" : "positive",
      {
        category,
        amount: after - before,
        percentage: change,
        highlight: (up ? "+" : "") + change + "%",
        compare: true,
      },
    );
  }
  if (newExpenses.length && oldExpenses.length) {
    compareSpend(null, sum(oldExpenses), sum(newExpenses));
    for (const [name, items] of oldGroups) {
      if (soleCategory) continue;
      compareSpend(name, sum(items), sum(newGroups.get(name) || []));
    }
  }

  const net = income - total;
  const oldIncome = sum(previous.filter((r) => r.type === "income"));
  const matchedIncome = sum(matched.filter((r) => r.type === "income"));
  if (
    previous.length &&
    matched.length &&
    (matchedIncome > 0 || oldIncome > 0)
  ) {
    const oldNet = oldIncome - sum(oldExpenses);
    const newNet = matchedIncome - sum(newExpenses);
    const delta = newNet - oldNet;
    add(
      "savings",
      "Net savings",
      "Net savings moved from " + money(oldNet) + " to " + money(newNet) + ".",
      delta > 0 ? 5 : 4,
      delta > 0 ? "positive" : "info",
      {
        amount: delta,
        highlight: (delta > 0 ? "+" : "") + money(delta),
        filter: "net",
        compare: true,
      },
    );
  }
  if (income > 0) {
    add(
      "rate",
      "Savings rate",
      "Income less expenses was " +
        money(net) +
        " on " +
        money(income) +
        " income.",
      4,
      "info",
      { amount: net, percentage: pct(net, income), filter: "net" },
    );
  }

  const candidate = spending.find(
    ([name, value]) =>
      discretionary.test(name) && value > 0 && value >= total * 0.1,
  );
  if (candidate && total > 0) {
    const [category, value] = candidate;
    const [low, mid, high] = [10, 15, 20].map((rate) =>
      Math.round((value * rate) / 100),
    );
    if (low)
      add(
        "suggestion",
        "Estimated savings",
        "Spend 20% less on " +
          category +
          " to save this amount. A 10% or 15% cut would save " +
          money(low) +
          " or " +
          money(mid) +
          ".",
        3,
        "suggestion",
        { category, amount: high },
      );
  }
  if (total > 0 && spending.every(([, value]) => value >= 0)) {
    const [category, amount] = spending[0];
    add(
      "top",
      "Largest category",
      category +
        " accounted for " +
        money(amount) +
        " of " +
        money(total) +
        " in expenses.",
      4,
      "info",
      { category, amount, percentage: pct(amount, total) },
    );
  }

  const elapsed = dayOf(p.end);
  const dates = new Set(purchases.map((r) => r.date));
  const hasWeek = rows.some(
    (r) => r.date < p.start || dayOf(r.date) <= elapsed - 6,
  );
  if (p.partial && elapsed >= 7 && hasWeek && dates.size >= 3 && total > 0) {
    add(
      "forecast",
      "Month-end estimate",
      "At " +
        money(Math.round(total / elapsed)) +
        " per calendar day, this is your projected monthly spend.",
      4,
      "info",
      { amount: Math.round((total * p.length) / elapsed) },
    );
  }
  if (p.month) habits(p, purchases, expenses, history, rows, dates, add);
  return insights.sort(
    (a, b) =>
      a.priority - b.priority ||
      Math.abs(b.percentage ?? 0) - Math.abs(a.percentage ?? 0) ||
      Math.abs(b.amount ?? 0) - Math.abs(a.amount ?? 0) ||
      a.id.localeCompare(b.id),
  );
}

function habits(p, purchases, expenses, history, rows, dates, add) {
  const weekend = (date) => [0, 6].includes(new Date(date).getUTCDay());
  const elapsed = dayOf(p.end);
  const days = Array.from(
    { length: elapsed },
    (_, i) => p.month + "-" + String(i + 1).padStart(2, "0"),
  );
  const weekends = days.filter(weekend).length;
  if (elapsed >= 14 && dates.size >= 4) {
    const satSun = sum(expenses.filter((r) => weekend(r.date))) / weekends;
    const weekdays =
      sum(expenses.filter((r) => !weekend(r.date))) / (elapsed - weekends);
    if (
      weekdays > 0 &&
      satSun >= 0 &&
      Math.abs(pct(satSun - weekdays, weekdays)) >= 10
    ) {
      const change = pct(satSun - weekdays, weekdays);
      add(
        "weekend",
        "Weekend spending",
        "Daily averages were " +
          money(Math.round(satSun)) +
          " on weekends and " +
          money(Math.round(weekdays)) +
          " on weekdays, including zero-spend days.",
        4,
        "info",
        {
          percentage: change,
          highlight: (change > 0 ? "+" : "") + change + "%",
        },
      );
    }
  }
  const frequent = [...group(purchases, (r) => r.category)].sort(
    (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]),
  )[0];
  if (frequent && frequent[1].length >= 4) {
    const [category, items] = frequent;
    add(
      "frequent",
      "Frequent purchases",
      category + " purchases totalled " + money(sum(items)) + ".",
      4,
      "info",
      { category, amount: sum(items), highlight: items.length + " purchases" },
    );
  }

  const repeated = group([...history, ...purchases], (r) =>
    JSON.stringify([r.category, r.description?.trim().toLowerCase(), r.cents]),
  );
  const seen = new Set();
  for (const items of repeated.values()) {
    const months = group(items, (r) => r.date.slice(0, 7));
    const cycle = [p.priorMonth, p.previous.slice(0, 7), p.month].map((m) =>
      months.get(m),
    );
    if (!cycle.every((list) => list?.length === 1)) continue;
    const due = cycle.map(([r]) => dayOf(r.date));
    const { category, description, cents } = cycle[2][0];
    if (Math.max(...due) - Math.min(...due) > 3 || seen.has(category)) continue;
    seen.add(category);
    add(
      "recurring",
      "Possible subscription",
      (description || category) +
        " repeated near the same date for three months. Check whether you still use it.",
      4,
      "info",
      {
        category,
        amount: cents,
        from: p.priorMonth + "-01",
        purchase: { description: description?.trim().toLowerCase(), cents },
      },
    );
  }

  // Only count complete days after recorded activity, within this report month.
  const first = rows.reduce(
    (date, row) => (row.date < date ? row.date : date),
    p.end,
  );
  const complete = days.filter((d) => d < p.today && d >= first);
  let streak = 0;
  for (const date of complete.reverse()) {
    if (dates.has(date)) break;
    streak++;
  }
  if (streak >= 2)
    add(
      "streak",
      "No-spend streak",
      "No purchases recorded for these consecutive completed days.",
      5,
      "positive",
      {
        highlight: streak + " days",
        from: complete[streak - 1],
        through: complete[0],
      },
    );
}
