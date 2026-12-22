# Pocketwise — Expense Tracker

A responsive personal finance dashboard built using **HTML5, CSS3 and Vanilla JavaScript (ES6+)**. It does not use React, Vue, Tailwind, or a charting framework.

## Features

- Add income and expense transactions with description, amount, type, category and date.
- Delete individual transactions.
- Live summary cards for total balance, income and expenses.
- Summary calculations implemented with JavaScript `reduce()`.
- Filter transactions by category, type and date range using `filter()`.
- Persist transaction data in browser `localStorage`.
- Native HTML Canvas doughnut chart showing expenses by category.
- Inline form validation for description, positive amount and date.
- Safe DOM rendering: user-provided descriptions are assigned with `textContent`.
- Dark and light themes, with the selected theme saved locally.
- Responsive layout using CSS Grid and Flexbox.

## Project structure

```text
EXPENSE-TRACKER/
├── index.html
├── style.css
├── script.js
└── README.md
```

## Setup

1. Download or clone this project.
2. Keep all four files in the same directory.
3. Open `index.html` in a modern browser.

No build step, package manager or server is required. You can also use the Live Server extension in Visual Studio Code for automatic browser refresh while developing.

## How to use

1. Enter a description and positive amount.
2. Select Income or Expense.
3. Choose a category and date.
4. Select **Add transaction**.
5. Review the summary and spending chart.
6. Use the filters to narrow the transaction list.
7. Select the delete icon beside a transaction to remove it.
8. Use the sun/moon control to switch themes.

## Data storage

Transactions are stored in `localStorage` under the key:

```text
pocketwise-transactions
```

The theme preference is stored under:

```text
pocketwise-theme
```

Data is specific to the browser and device profile. Clearing browser site data can remove saved transactions. This app does not sync data between devices and is intended as a local learning project, not a secure financial record system.

## Implementation notes

- `reduce()` calculates total income and expenses.
- `filter()` applies category, type and inclusive date-range filters.
- `reduce()` groups expenses by category for the chart.
- Canvas is drawn directly with the 2D rendering context; there is no Chart.js dependency.
- Transaction descriptions are inserted using `textContent`, not interpolated into `innerHTML`.
- Transaction IDs use `crypto.randomUUID()` when available, with a fallback.

## Possible improvements

- Edit existing transactions.
- Export and import transactions as CSV or JSON.
- Add monthly reports and date presets.
- Add recurring transactions and budgets.
- Add automated tests for validation, filtering and calculations.
