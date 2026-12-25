# 💸 SpendSense — Smart Expense Tracker

![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-yellow)
![Dependencies](https://img.shields.io/badge/dependencies-zero-brightgreen)
![Offline](https://img.shields.io/badge/works-offline-blue)
![Tests](https://img.shields.io/badge/tests-23%20passing-brightgreen)
![License](https://img.shields.io/badge/license-MIT-green)

An expense tracker that **auto-categorises your spending as you type** using a
weighted keyword rule engine — no backend, no accounts, no CDN, no tracking.
Everything runs in your browser and persists in `localStorage`, so it works
fully offline and your financial data never leaves your device.

## 🎯 Problem Statement

Manual expense trackers fail because categorising every entry is tedious.
SpendSense removes that friction: type *"Swiggy dinner"*, *"Uber to office"* or
*"electricity bill"* and it instantly predicts the category with a confidence
score and an explanation of which keywords matched — then visualises monthly
spending and warns you before you blow your budget.

## ✨ Features

- **Auto-categorisation** into 8 categories — food, transport, shopping, bills,
  entertainment, health, education, other — via a weighted phrase-matching
  rule engine with confidence scores and matched-keyword explanations
- **Live prediction** while typing, before you even submit
- **Monthly analytics**: total, count, top category, average per expense
- **Charts drawn in vanilla JS on `<canvas>`** — category bar chart + donut
  share chart (zero chart libraries, works offline)
- **Budget alerts**: set a monthly budget; progress bar turns amber at 80%
  and red with a warning when exceeded
- **localStorage persistence** — data survives reloads, no server needed
- **Sample data loader** to explore instantly, month filter, delete entries

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| UI | HTML5 + CSS3 (dark theme, responsive) |
| Logic | Vanilla JavaScript (ES6), no frameworks |
| Charts | Hand-drawn HTML5 Canvas |
| Storage | Browser `localStorage` |
| Tests | Node.js built-in `assert` (no npm dependencies) |

## 🏗 Architecture

```mermaid
flowchart TD
    A[index.html] --> B[js/app.js<br/>UI, state, charts]
    B --> C[js/categorizer.js<br/>pure rule engine]
    C --> D[Weighted keyword rules<br/>8 categories]
    C --> E[categorize&#40;&#41; → category<br/>+ confidence + matches]
    C --> F[summariseMonth&#40;&#41; → totals<br/>by category]
    B --> G[(localStorage<br/>expenses + budget)]
    B --> H[Canvas bar chart]
    B --> I[Canvas donut chart]
    J[tests/categorizer.test.js<br/>Node] --> C
```

`js/categorizer.js` is pure logic with a UMD-style export, so the **exact same
file** runs in the browser and is unit-tested in Node — no duplication.

## 🚀 Setup & Run

No installation, no build step.

**Option 1 — just open it:**

```bash
# open index.html in any modern browser (double-click works)
```

**Option 2 — serve locally:**

```bash
git clone https://github.com/pugalbalasundaram/SpendSense.git
cd SpendSense
python3 -m http.server 8000
# then visit http://localhost:8000
```

**Run the tests** (requires Node.js, no `npm install` needed):

```bash
node tests/categorizer.test.js
# → All 23 tests passed.
```

## 📁 Project Structure

```
SpendSense/
├── index.html              # page structure
├── css/
│   └── style.css           # dark-theme styling
├── js/
│   ├── categorizer.js      # pure rule engine (browser + Node)
│   └── app.js              # UI state, localStorage, canvas charts
├── tests/
│   └── categorizer.test.js # 23 dependency-free Node tests
├── LICENSE
└── README.md
```

## 🔭 Future Scope

- Learn from user corrections (per-user keyword weights)
- CSV import/export and recurring-expense detection
- Multi-month trend line and category-wise budget caps
- PWA packaging for installable offline use on mobile
- Optional ML classifier (e.g. TF-IDF + logistic regression) trained on
  corrections, falling back to the rule engine for cold start

## 👤 Author

**Pugal Balasundaram** — AI/ML Engineer (LLMs, RAG, NLP, Python)
GitHub: [github.com/pugalbalasundaram](https://github.com/pugalbalasundaram)

## 📄 License

MIT — see [LICENSE](LICENSE).
