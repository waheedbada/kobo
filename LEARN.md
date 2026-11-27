# Study guide: Kobo

Read this file with `app.js` open beside it. Go through the sections in order. For each one, find the code it talks about, then change something small and refresh the browser to see what happens. Breaking code and fixing it is the fastest way to learn.

> This file is for you. You can delete it before you push, or keep it. It's fine either way.

---

## Part 1: The big picture (read first)

A web page has three layers:

| File | Job | Analogy |
|---|---|---|
| `index.html` | Structure: what's on the page | The walls of a house |
| `style.css` | Appearance: colours, spacing, layout | The paint and furniture |
| `app.js` | Behaviour: what happens when you click | The electricity |

**The one idea that holds this whole app together:**

```
user does something  →  update the `transactions` array  →  save  →  render()
```

We never edit the screen directly to "add a row". We change the data, then redraw everything from the data. React (your second project) is built on exactly this idea, so if you understand it here, React will make sense.

---

## Part 2: JavaScript basics you need, with examples from the code

### Variables: `const` and `let`
```js
const STORAGE_KEY = "kobo.transactions"; // const = can't be reassigned
let transactions = loadTransactions();    // let = can be reassigned later
```
Use `const` by default. Use `let` only when you'll reassign the variable. We reassign `transactions` when deleting (`transactions = transactions.filter(...)`).

### Objects and arrays
```js
// An object groups related values under names (keys)
{ id: "abc", description: "Bus fare", amount: 500, type: "expense" }

// An array is an ordered list. `transactions` is an array of objects.
```
You read a value with a dot: `tx.amount`.

### Functions
```js
function formatNaira(amount) {
  return nairaFormatter.format(amount);
}
```
A function takes input (`amount`) and returns output. **Arrow functions** are a shorter way to write the same thing:
```js
(tx) => tx.type === "income"
// means: function (tx) { return tx.type === "income"; }
```

### Template literals
```js
`${tx.category} · ${formatDate(tx.date)}`
```
Backticks let you put variables inside a string with `${ }`.

### The three array methods interviewers ask about most
Look at `renderSummary()`:
```js
const income = monthTx
  .filter((tx) => tx.type === "income")      // keep only income
  .reduce((total, tx) => total + tx.amount, 0); // add them up, starting from 0
```
- **`filter`** keeps the items where the function returns `true`
- **`map`** turns every item into something new (see the CSV export)
- **`reduce`** squashes the whole array down to one value (a total)

**Exercise:** In the browser console (F12 → Console), type:
```js
[1, 2, 3, 4].filter(n => n > 2)          // [3, 4]
[1, 2, 3].map(n => n * 10)               // [10, 20, 30]
[1, 2, 3].reduce((sum, n) => sum + n, 0) // 6
```

---

## Part 3: How JavaScript talks to the page (the DOM)

**DOM** = Document Object Model. It's the browser's live version of your HTML, and JavaScript can read and change it.

```js
const form = document.querySelector("#tx-form"); // find an element by its id
balanceEl.textContent = "₦5,000.00";             // change its text
const li = document.createElement("li");         // make a new element
listEl.appendChild(li);                          // put it on the page
```

### Events
```js
form.addEventListener("submit", (event) => {
  event.preventDefault(); // forms reload the page by default. This stops it.
  ...
});
```
`addEventListener` means "when X happens to this element, run this function".

### Event delegation (a favourite interview question)
Instead of adding a click listener to every delete button, we add **one** listener to the whole list:
```js
listEl.addEventListener("click", (event) => {
  const button = event.target.closest(".tx__delete");
  if (!button) return;          // the click wasn't on a delete button
  const id = button.dataset.id; // read data-id="..." from the button
  ...
});
```
**Why?** Buttons are created and destroyed every time we render. One listener on the parent keeps working for buttons that don't exist yet. Clicks "bubble up" from the button to its parents, so the list hears them.

---

## Part 4: Saving data with localStorage

```js
localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions)); // save
JSON.parse(localStorage.getItem(STORAGE_KEY));                   // load
```
`localStorage` only stores **strings**, so we convert our array to a string (`JSON.stringify`) when saving and back again (`JSON.parse`) when loading.

The `try { } catch { }` blocks are there because storage can fail, for example in some private browsing modes. If it fails, we don't crash. We carry on without saving.

**Exercise:** Add a transaction, then go to F12 → Application → Local Storage. Find `kobo.transactions` and look at the saved data.

---

## Part 5: The details that make you look careful

Point these out in an interview. They show you think about real users.

1. **XSS protection.** We use `textContent`, not `innerHTML`, for anything the user typed. If someone types `<img src=x onerror=alert(1)>` as a description, it shows up as plain text instead of running as code.
2. **Timezone bug avoided.** `new Date().toISOString()` gives the date in UTC. In Lagos (UTC+1), between midnight and 1 a.m. that would be *yesterday*. `today()` builds the date from local time instead.
3. **Money rounding.** `Math.round(amount * 100) / 100` keeps amounts to 2 decimal places.
4. **Naira formatting.** `Intl.NumberFormat("en-NG", { currency: "NGN" })` is the browser's built-in formatter. We don't hand-write commas.
5. **Validation with clear messages** instead of silently doing nothing.
6. **Accessibility:** `aria-label` on icon-only buttons, so screen readers can announce them.

---

## Part 6: CSS you should be able to explain

- **CSS variables** (`--primary: #0a7d47`): dark mode works by swapping these values when `<html data-theme="dark">` is set.
- **Grid**: `grid-template-columns: repeat(3, 1fr)` makes three equal columns for the summary cards.
- **Flexbox**: used for rows like the header and filters.
- **Media query**: `@media (max-width: 720px)` stacks everything into one column on phones.
- The chart is just `<div>`s whose `width` is set to a percentage by JavaScript.

---

## Part 7: Practice questions (answer these out loud)

1. Walk me through what happens when I click "Add".
2. Why do you call `render()` after every change instead of just adding one `<li>`?
3. What's the difference between `textContent` and `innerHTML`? Why does it matter?
4. What is event delegation? Where did you use it?
5. Why do you need `JSON.stringify` before saving to localStorage?
6. What does `event.preventDefault()` do?
7. Explain `filter`, `map` and `reduce` with an example from your code.
8. What would you need to add to make data sync across devices? (Answer: a backend and database, plus user accounts.)
9. How does dark mode work?
10. What would you improve next? (See "What I'd add next" in the README.)

## Small changes to try yourself (do at least 2, then commit them)

- Add a new expense category, "Health". (Hint: the `CATEGORIES` object.)
- Show the number of transactions next to the "Transactions" heading.
- Add a confirmation `confirm("Delete this?")` before deleting.
- **Harder:** Let the user set a monthly budget and show a warning when expenses go over it.

Making your own commits matters. Recruiters look at commit history, and these changes give you real code of your own to talk about.
