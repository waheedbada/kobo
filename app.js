/*
 * Kobo — Naira Budget Tracker
 * ---------------------------------------------------------
 * How this file is organised:
 *   1. Constants and state   (the data the app remembers)
 *   2. DOM references        (handles to HTML elements)
 *   3. Helper functions      (small reusable tools)
 *   4. Storage               (saving/loading from localStorage)
 *   5. Render functions      (turn state into HTML on screen)
 *   6. Event handlers        (respond to clicks and typing)
 *   7. Start the app
 *
 * The core idea: we keep ALL data in the `transactions` array.
 * Whenever it changes, we save it and call render() to redraw
 * the screen from scratch. The screen is always a reflection
 * of the data — never the other way round.
 */

// ===== 1. Constants and state =====

const STORAGE_KEY = "kobo.transactions";
const THEME_KEY = "kobo.theme";

const CATEGORIES = {
  expense: ["Food", "Transport", "Data & Airtime", "Rent", "School", "Fun", "Other"],
  income: ["Allowance", "Salary", "Freelance", "Gift", "Other"],
};

// A transaction looks like:
// { id: "abc123", description: "Bus fare", amount: 500,
//   type: "expense", category: "Transport", date: "2026-11-25" }
let transactions = loadTransactions();

// Filters for the list. month is "YYYY-MM", or "" for all time.
const filters = {
  month: currentMonth(),
  type: "all",
};

// ===== 2. DOM references =====

const form = document.querySelector("#tx-form");
const descriptionInput = document.querySelector("#description");
const amountInput = document.querySelector("#amount");
const typeSelect = document.querySelector("#type");
const categorySelect = document.querySelector("#category");
const dateInput = document.querySelector("#date");
const formError = document.querySelector("#form-error");

const balanceEl = document.querySelector("#balance");
const incomeEl = document.querySelector("#income");
const expensesEl = document.querySelector("#expenses");

const listEl = document.querySelector("#tx-list");
const emptyStateEl = document.querySelector("#empty-state");
const chartEl = document.querySelector("#chart");

const filterMonthInput = document.querySelector("#filter-month");
const clearMonthBtn = document.querySelector("#clear-month");
const filterTypeSelect = document.querySelector("#filter-type");
const exportBtn = document.querySelector("#export-csv");
const themeToggle = document.querySelector("#theme-toggle");

// ===== 3. Helper functions =====

// Formats a number as Naira, e.g. 1500 -> "₦1,500.00"
const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
});
function formatNaira(amount) {
  return nairaFormatter.format(amount);
}

// Today's date as "YYYY-MM-DD" in the user's LOCAL time.
// (new Date().toISOString() uses UTC, which can give the wrong
// day late at night — a classic bug worth knowing about.)
function today() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

function currentMonth() {
  return today().slice(0, 7); // "YYYY-MM"
}

// Turns "2026-11-25" into "25 Nov 2026"
function formatDate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// A simple unique id: time + random characters
function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Transactions in the selected month (ignores the type filter).
// Used for the summary cards and the chart.
function transactionsInSelectedMonth() {
  if (filters.month === "") return transactions;
  return transactions.filter((tx) => tx.date.startsWith(filters.month));
}

// ===== 4. Storage =====

function loadTransactions() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    // If storage is blocked or the data is corrupted, start fresh
    return [];
  }
}

function saveTransactions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch {
    // Storage can fail (private mode, full disk). The app still works for this visit.
  }
}

// ===== 5. Render functions =====

function render() {
  renderSummary();
  renderList();
  renderChart();
}

function renderSummary() {
  const monthTx = transactionsInSelectedMonth();

  // reduce() walks the array and builds up one total
  const income = monthTx
    .filter((tx) => tx.type === "income")
    .reduce((total, tx) => total + tx.amount, 0);

  const expenses = monthTx
    .filter((tx) => tx.type === "expense")
    .reduce((total, tx) => total + tx.amount, 0);

  balanceEl.textContent = formatNaira(income - expenses);
  incomeEl.textContent = formatNaira(income);
  expensesEl.textContent = formatNaira(expenses);
}

function renderList() {
  let visible = transactionsInSelectedMonth();
  if (filters.type !== "all") {
    visible = visible.filter((tx) => tx.type === filters.type);
  }

  // Newest first. [...visible] makes a copy so we don't reorder the original.
  visible = [...visible].sort((a, b) => b.date.localeCompare(a.date));

  listEl.innerHTML = ""; // clear the old list
  emptyStateEl.hidden = visible.length > 0;

  for (const tx of visible) {
    listEl.appendChild(createTransactionItem(tx));
  }
}

// Builds one <li> for a transaction.
// We use textContent (not innerHTML) for user-typed text so that
// someone typing "<script>" can't inject code into the page (XSS).
function createTransactionItem(tx) {
  const li = document.createElement("li");
  li.className = "tx";

  const info = document.createElement("div");
  const desc = document.createElement("p");
  desc.className = "tx__desc";
  desc.textContent = tx.description;
  const meta = document.createElement("p");
  meta.className = "tx__meta";
  meta.textContent = `${tx.category} · ${formatDate(tx.date)}`;
  info.append(desc, meta);

  const amount = document.createElement("p");
  amount.className = `tx__amount tx__amount--${tx.type}`;
  const sign = tx.type === "income" ? "+" : "−";
  amount.textContent = `${sign}${formatNaira(tx.amount)}`;

  const del = document.createElement("button");
  del.className = "tx__delete";
  del.type = "button";
  del.textContent = "✕";
  del.dataset.id = tx.id; // used by the click handler to know which one to delete
  del.setAttribute("aria-label", `Delete ${tx.description}`);

  li.append(info, amount, del);
  return li;
}

function renderChart() {
  const expenses = transactionsInSelectedMonth().filter((tx) => tx.type === "expense");

  // Group: { Food: 12000, Transport: 3500, ... }
  const totals = {};
  for (const tx of expenses) {
    totals[tx.category] = (totals[tx.category] || 0) + tx.amount;
  }

  // Convert to [["Food", 12000], ...] and sort biggest first
  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);

  chartEl.innerHTML = "";
  if (entries.length === 0) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "No expenses for this period.";
    chartEl.appendChild(p);
    return;
  }

  const max = entries[0][1]; // biggest category sets the 100% width

  for (const [category, total] of entries) {
    const row = document.createElement("div");
    row.className = "chart__row";

    const label = document.createElement("span");
    label.textContent = category;

    const track = document.createElement("div");
    track.className = "chart__track";
    const bar = document.createElement("div");
    bar.className = "chart__bar";
    bar.style.width = `${(total / max) * 100}%`;
    bar.textContent = formatNaira(total);
    track.appendChild(bar);

    row.append(label, track);
    chartEl.appendChild(row);
  }
}

// Fills the category <select> based on the chosen type
function renderCategoryOptions() {
  const options = CATEGORIES[typeSelect.value];
  categorySelect.innerHTML = "";
  for (const name of options) {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    categorySelect.appendChild(option);
  }
}

// ===== 6. Event handlers =====

form.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the browser from reloading the page

  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const date = dateInput.value;

  // Validation: tell the user what's wrong instead of failing silently
  if (description === "") return showError("Please enter a description.");
  if (!Number.isFinite(amount) || amount <= 0) return showError("Amount must be more than ₦0.");
  if (date === "") return showError("Please pick a date.");

  transactions.push({
    id: makeId(),
    description,
    amount: Math.round(amount * 100) / 100, // keep 2 decimal places
    type: typeSelect.value,
    category: categorySelect.value,
    date,
  });

  saveTransactions();
  showError("");

  // Jump the filter to the month of the new transaction so the user sees it
  if (filters.month !== "" && !date.startsWith(filters.month)) {
    filters.month = date.slice(0, 7);
    filterMonthInput.value = filters.month;
  }

  render();

  // Reset the text fields but keep type/category/date for quick entry
  descriptionInput.value = "";
  amountInput.value = "";
  descriptionInput.focus();
});

function showError(message) {
  formError.textContent = message;
}

typeSelect.addEventListener("change", renderCategoryOptions);

// Event delegation: ONE listener on the list handles every delete
// button, even ones created later.
listEl.addEventListener("click", (event) => {
  const button = event.target.closest(".tx__delete");
  if (!button) return;

  const id = button.dataset.id;
  transactions = transactions.filter((tx) => tx.id !== id);
  saveTransactions();
  render();
});

filterMonthInput.addEventListener("change", () => {
  filters.month = filterMonthInput.value;
  render();
});

clearMonthBtn.addEventListener("click", () => {
  filters.month = "";
  filterMonthInput.value = "";
  render();
});

filterTypeSelect.addEventListener("change", () => {
  filters.type = filterTypeSelect.value;
  render();
});

exportBtn.addEventListener("click", () => {
  const header = "Date,Description,Category,Type,Amount";
  // Wrap text in quotes and double any quotes inside, the CSV rule
  const escape = (text) => `"${String(text).replace(/"/g, '""')}"`;
  const rows = transactions.map((tx) =>
    [tx.date, escape(tx.description), escape(tx.category), tx.type, tx.amount].join(",")
  );
  const csv = [header, ...rows].join("\n");

  // Create a temporary file in memory and "click" a download link
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `kobo-transactions-${today()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
});

themeToggle.addEventListener("click", () => {
  const isDark = document.documentElement.dataset.theme === "dark";
  setTheme(isDark ? "light" : "dark");
});

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
}

// ===== 7. Start the app =====

function init() {
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem(THEME_KEY);
  } catch {}
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  setTheme(savedTheme || (prefersDark ? "dark" : "light"));

  dateInput.value = today();
  filterMonthInput.value = filters.month;
  renderCategoryOptions();
  render();
}

init();
