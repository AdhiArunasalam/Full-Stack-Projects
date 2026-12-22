
"use strict";

const STORAGE_KEY = "pocketwise-transactions";
const THEME_KEY = "pocketwise-theme";

const elements = {
  form: document.getElementById("transaction-form"),
  description: document.getElementById("description"),
  amount: document.getElementById("amount"),
  type: document.getElementById("type"),
  category: document.getElementById("category"),
  date: document.getElementById("date"),
  descriptionError: document.getElementById("description-error"),
  amountError: document.getElementById("amount-error"),
  dateError: document.getElementById("date-error"),
  balance: document.getElementById("total-balance"),
  income: document.getElementById("total-income"),
  expenses: document.getElementById("total-expenses"),
  transactionList: document.getElementById("transaction-list"),
  emptyState: document.getElementById("empty-state"),
  count: document.getElementById("transaction-count"),
  filterCategory: document.getElementById("filter-category"),
  filterType: document.getElementById("filter-type"),
  startDate: document.getElementById("start-date"),
  endDate: document.getElementById("end-date"),
  clearFilters: document.getElementById("clear-filters"),
  chart: document.getElementById("expense-chart"),
  chartTotal: document.getElementById("chart-total"),
  chartLegend: document.getElementById("chart-legend"),
  themeToggle: document.getElementById("theme-toggle"),
  themeIcon: document.getElementById("theme-icon"),
  todayLabel: document.getElementById("today-label")
};

const CATEGORY_COLORS = {
  Food: "#f4b66a",
  Transport: "#7eb9f4",
  Shopping: "#c49af5",
  Bills: "#ef8fa6",
  Education: "#83d4c1",
  Health: "#e9d47c",
  Entertainment: "#8e9df5",
  Salary: "#9bdc75",
  Other: "#a2aaba"
};

const CATEGORY_ICONS = {
  Food: "🍽",
  Transport: "↗",
  Shopping: "◇",
  Bills: "▤",
  Education: "✎",
  Health: "✚",
  Entertainment: "♫",
  Salary: "₹",
  Other: "◈"
};

let transactions = loadTransactions();

function loadTransactions() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];

    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((item) =>
      item &&
      typeof item.id === "string" &&
      typeof item.description === "string" &&
      Number.isFinite(Number(item.amount)) &&
      Number(item.amount) > 0 &&
      ["income", "expense"].includes(item.type) &&
      typeof item.category === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.date)
    ).map((item) => ({ ...item, amount: Number(item.amount) }));
  } catch (error) {
    console.error("Could not load saved transactions:", error);
    return [];
  }
}

function saveTransactions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch (error) {
    console.error("Could not save transactions:", error);
    window.alert("Your browser could not save this transaction. Check available storage.");
  }
}

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2
});

function formatCurrency(value) {
  return currencyFormatter.format(value);
}

function formatDate(dateString) {
  // Parse date-only strings locally to avoid timezone shifting.
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}

function getTodayISO() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function showError(input, errorElement, message) {
  errorElement.textContent = message;
  input.classList.toggle("input-invalid", Boolean(message));
  input.setAttribute("aria-invalid", message ? "true" : "false");
}

function validateForm() {
  let valid = true;
  const description = elements.description.value.trim();
  const amount = Number(elements.amount.value);
  const date = elements.date.value;

  if (!description) {
    showError(elements.description, elements.descriptionError, "Please enter a description.");
    valid = false;
  } else {
    showError(elements.description, elements.descriptionError, "");
  }

  if (!elements.amount.value || !Number.isFinite(amount) || amount <= 0) {
    showError(elements.amount, elements.amountError, "Enter an amount greater than zero.");
    valid = false;
  } else {
    showError(elements.amount, elements.amountError, "");
  }

  if (!date) {
    showError(elements.date, elements.dateError, "Please choose a date.");
    valid = false;
  } else if (date > getTodayISO()) {
    showError(elements.date, elements.dateError, "Date cannot be in the future.");
    valid = false;
  } else {
    showError(elements.date, elements.dateError, "");
  }

  return valid;
}

function addTransaction(event) {
  event.preventDefault();

  if (!validateForm()) return;

  const transaction = {
    id: (window.crypto && typeof window.crypto.randomUUID === "function")
      ? window.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    description: elements.description.value.trim(),
    amount: Number(elements.amount.value),
    type: elements.type.value,
    category: elements.category.value,
    date: elements.date.value
  };

  transactions.unshift(transaction);
  saveTransactions();
  elements.form.reset();
  elements.date.value = getTodayISO();
  clearValidationMessages();
  renderApp();
  elements.description.focus();
}

function deleteTransaction(id) {
  const transaction = transactions.find((item) => item.id === id);
  if (!transaction) return;

  const confirmed = window.confirm(`Delete "${transaction.description}"?`);
  if (!confirmed) return;

  transactions = transactions.filter((item) => item.id !== id);
  saveTransactions();
  renderApp();
}

function clearValidationMessages() {
  showError(elements.description, elements.descriptionError, "");
  showError(elements.amount, elements.amountError, "");
  showError(elements.date, elements.dateError, "");
}

function calculateSummary() {
  const totals = transactions.reduce((summary, transaction) => {
    if (transaction.type === "income") {
      summary.income += transaction.amount;
    } else {
      summary.expenses += transaction.amount;
    }
    return summary;
  }, { income: 0, expenses: 0 });

  return {
    ...totals,
    balance: totals.income - totals.expenses
  };
}

function renderSummary() {
  const summary = calculateSummary();
  elements.balance.textContent = formatCurrency(summary.balance);
  elements.income.textContent = formatCurrency(summary.income);
  elements.expenses.textContent = formatCurrency(summary.expenses);
  elements.chartTotal.textContent = compactCurrency(summary.expenses);
}

function compactCurrency(value) {
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}k`;
  return `₹${Math.round(value)}`;
}

// ------------------------------
// 8. Filtering (filter)
// ------------------------------
function getFilteredTransactions() {
  const category = elements.filterCategory.value;
  const type = elements.filterType.value;
  const start = elements.startDate.value;
  const end = elements.endDate.value;

  return transactions.filter((transaction) => {
    const matchesCategory = category === "all" || transaction.category === category;
    const matchesType = type === "all" || transaction.type === type;
    const matchesStart = !start || transaction.date >= start;
    const matchesEnd = !end || transaction.date <= end;

    return matchesCategory && matchesType && matchesStart && matchesEnd;
  }).sort((a, b) => b.date.localeCompare(a.date));
}

function createTransactionRow(transaction) {
  const row = document.createElement("article");
  row.className = "transaction-row";

  const avatar = document.createElement("span");
  avatar.className = "transaction-avatar";
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = CATEGORY_ICONS[transaction.category] || CATEGORY_ICONS.Other;

  const main = document.createElement("div");
  main.className = "transaction-main";

  const description = document.createElement("p");
  description.className = "transaction-description";
  // textContent treats user input as text, not executable HTML.
  description.textContent = transaction.description;

  const meta = document.createElement("p");
  meta.className = "transaction-meta";
  meta.textContent = `${transaction.category} · ${formatDate(transaction.date)}`;

  main.append(description, meta);

  const right = document.createElement("div");
  right.className = "transaction-right";

  const amount = document.createElement("p");
  amount.className = `transaction-amount ${transaction.type}`;
  const sign = transaction.type === "income" ? "+" : "−";
  amount.textContent = `${sign} ${formatCurrency(transaction.amount)}`;

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-button";
  deleteButton.type = "button";
  deleteButton.textContent = "×";
  deleteButton.setAttribute("aria-label", `Delete transaction: ${transaction.description}`);
  deleteButton.addEventListener("click", () => deleteTransaction(transaction.id));

  right.append(amount, deleteButton);
  row.append(avatar, main, right);

  return row;
}

function renderTransactions() {
  const filtered = getFilteredTransactions();
  elements.transactionList.replaceChildren();

  filtered.forEach((transaction) => {
    elements.transactionList.appendChild(createTransactionRow(transaction));
  });

  elements.emptyState.hidden = filtered.length > 0;
  elements.count.textContent = `${filtered.length} ${filtered.length === 1 ? "record" : "records"}`;
}

function renderChart() {
  const canvas = elements.chart;
  const context = canvas.getContext("2d");
  if (!context) return;

  const bounds = canvas.getBoundingClientRect();
  const cssSize = Math.max(1, Math.floor(bounds.width || 270));
  const pixelRatio = window.devicePixelRatio || 1;

  canvas.width = cssSize * pixelRatio;
  canvas.height = cssSize * pixelRatio;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  const expenseByCategory = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((totals, transaction) => {
      totals[transaction.category] = (totals[transaction.category] || 0) + transaction.amount;
      return totals;
    }, {});

  const entries = Object.entries(expenseByCategory).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, amount]) => sum + amount, 0);

  context.clearRect(0, 0, cssSize, cssSize);

  const center = cssSize / 2;
  const radius = cssSize * 0.39;
  const lineWidth = Math.max(17, cssSize * 0.105);

  // Background ring remains visible when there are no expenses.
  context.beginPath();
  context.arc(center, center, radius, 0, Math.PI * 2);
  context.strokeStyle = getCssVariable("--surface-soft");
  context.lineWidth = lineWidth;
  context.stroke();

  if (total > 0) {
    let startAngle = -Math.PI / 2;
    entries.forEach(([category, amount]) => {
      const slice = (amount / total) * Math.PI * 2;
      context.beginPath();
      context.arc(center, center, radius, startAngle, startAngle + slice);
      context.strokeStyle = CATEGORY_COLORS[category] || CATEGORY_COLORS.Other;
      context.lineWidth = lineWidth;
      context.lineCap = "butt";
      context.stroke();
      startAngle += slice;
    });
  }

  elements.chartLegend.replaceChildren();

  if (entries.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-chart";
    empty.textContent = "Add an expense to see your breakdown.";
    elements.chartLegend.appendChild(empty);
    return;
  }

  entries.forEach(([category, amount]) => {
    const item = document.createElement("div");
    item.className = "legend-item";

    const dot = document.createElement("span");
    dot.className = "legend-dot";
    dot.style.backgroundColor = CATEGORY_COLORS[category] || CATEGORY_COLORS.Other;

    const name = document.createElement("span");
    name.className = "legend-name";
    name.textContent = category;

    const value = document.createElement("span");
    value.className = "legend-value";
    value.textContent = `${Math.round((amount / total) * 100)}%`;

    item.append(dot, name, value);
    elements.chartLegend.appendChild(item);
  });
}

function getCssVariable(name) {
  return getComputedStyle(document.body).getPropertyValue(name).trim();
}

function applyTheme(theme) {
  const isLight = theme === "light";
  document.body.classList.toggle("light-theme", isLight);
  elements.themeIcon.textContent = isLight ? "☾" : "☼";
  elements.themeToggle.setAttribute(
    "aria-label",
    isLight ? "Switch to dark mode" : "Switch to light mode"
  );
}

function toggleTheme() {
  const nextTheme = document.body.classList.contains("light-theme") ? "dark" : "light";
  try {
    localStorage.setItem(THEME_KEY, nextTheme);
  } catch (error) {
    console.warn("Could not save theme preference:", error);
  }
  applyTheme(nextTheme);
  renderChart();
}

function renderApp() {
  renderSummary();
  renderTransactions();
  renderChart();
}

function initializeApp() {
  elements.date.value = getTodayISO();
  elements.todayLabel.textContent = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(new Date());

  let savedTheme = "dark";
  try {
    savedTheme = localStorage.getItem(THEME_KEY) || "dark";
  } catch (error) {
    console.warn("Could not read theme preference:", error);
  }
  applyTheme(savedTheme);

  elements.form.addEventListener("submit", addTransaction);
  elements.clearFilters.addEventListener("click", () => {
    elements.filterCategory.value = "all";
    elements.filterType.value = "all";
    elements.startDate.value = "";
    elements.endDate.value = "";
    renderTransactions();
  });

  [
    elements.filterCategory,
    elements.filterType,
    elements.startDate,
    elements.endDate
  ].forEach((control) => {
    control.addEventListener("change", renderTransactions);
  });

  elements.themeToggle.addEventListener("click", toggleTheme);

  elements.description.addEventListener("input", () => {
    if (elements.description.value.trim()) {
      showError(elements.description, elements.descriptionError, "");
    }
  });
  elements.amount.addEventListener("input", () => {
    if (Number(elements.amount.value) > 0) {
      showError(elements.amount, elements.amountError, "");
    }
  });
  elements.date.addEventListener("change", () => {
    if (elements.date.value && elements.date.value <= getTodayISO()) {
      showError(elements.date, elements.dateError, "");
    }
  });

  renderApp();
}

document.addEventListener("DOMContentLoaded", initializeApp);
