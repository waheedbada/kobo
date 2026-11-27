# Kobo — Naira Budget Tracker

A clean, responsive budget tracker for students and young professionals in Nigeria. You can log income and expenses in Naira, see where your money goes each month, and export your records to a spreadsheet.

**Live demo:** https://YOUR-USERNAME.github.io/kobo/  <!-- replace after deploying -->

![Kobo screenshot](screenshot.png)

## Features

- Add income and expenses with a category and date
- Balance, income and expense totals for any month, or for all time
- Spending-by-category bar chart, drawn with plain CSS (no chart library)
- Filter transactions by month and by type
- Export all transactions to CSV (opens in Excel or Google Sheets)
- Light and dark mode, which remembers your choice
- Data saved in the browser with `localStorage`, so there's no sign-up and it works offline
- Responsive layout for phones and desktops
- Safe rendering: user input is written with `textContent`, which prevents XSS

## Tech

- HTML5, CSS3 (custom properties, Grid, Flexbox, media queries)
- Vanilla JavaScript (ES6+): DOM manipulation, event delegation, array methods (`map`, `filter`, `reduce`, `sort`), `Intl.NumberFormat`, `localStorage`, `Blob` downloads

No frameworks and no build step, on purpose. The project shows core JavaScript skills.

## Run it locally

```bash
git clone https://github.com/YOUR-USERNAME/kobo.git
cd kobo
# Open index.html in your browser, or use the VS Code "Live Server" extension
```

## How it works

All data lives in one array, `transactions`. Every change (add, delete, filter) updates that array, saves it to `localStorage`, and calls `render()`. `render()` then redraws the summary, the list and the chart from the data. Because the screen is always rebuilt from the data, the two can never drift out of sync.

## What I'd add next

- Monthly budgets per category with warnings when you go over
- Edit an existing transaction
- Sync across devices with a backend (e.g. Firebase or Supabase)

## Author

**YOUR NAME** — Computer Science, University of Lagos
[LinkedIn](https://linkedin.com/in/YOUR-PROFILE) · [Email](mailto:you@example.com)
