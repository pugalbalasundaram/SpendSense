'use strict';
/* SpendSense UI: localStorage persistence + vanilla canvas charts (offline). */
(function () {
  var C = window.SpendSenseCategorizer;
  var LS_EXPENSES = 'spendsense.expenses.v1';
  var LS_BUDGET = 'spendsense.budget.v1';
  var COLORS = {
    food: '#f59e0b', transport: '#38bdf8', shopping: '#a78bfa', bills: '#f87171',
    entertainment: '#f472b6', health: '#34d399', education: '#facc15', other: '#94a3b8'
  };

  var $ = function (id) { return document.getElementById(id); };
  var expenses = load(LS_EXPENSES, []);
  var budget = Number(localStorage.getItem(LS_BUDGET)) || 0;

  function load(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; }
    catch (e) { return fallback; }
  }
  function save() { localStorage.setItem(LS_EXPENSES, JSON.stringify(expenses)); }
  function inr(n) { return '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 }); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function currentMonth() { return $('month-filter').value || new Date().toISOString().slice(0, 7); }

  /* ---------- add / delete / sample ---------- */
  function addExpense(amount, description, date) {
    var result = C.categorize(description);
    expenses.push({
      id: Date.now() + '-' + Math.random().toString(36).slice(2, 8),
      amount: amount, description: description, date: date,
      category: result.category, confidence: result.confidence
    });
    save();
  }

  $('expense-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var amount = parseFloat($('amount').value);
    var description = $('description').value.trim();
    var date = $('date').value;
    if (!(amount > 0) || !description || !date) return;
    addExpense(amount, description, date);
    $('month-filter').value = date.slice(0, 7);
    ev.target.reset();
    $('date').value = new Date().toISOString().slice(0, 10);
    $('prediction').textContent = '';
    render();
  });

  // Live category prediction as the user types.
  $('description').addEventListener('input', function () {
    var text = this.value.trim();
    if (!text) { $('prediction').textContent = ''; return; }
    var r = C.categorize(text);
    var why = r.matched.length
      ? ' (matched: ' + r.matched.map(function (m) { return m.phrase; }).join(', ') + ')'
      : ' (no keyword matched)';
    $('prediction').innerHTML = 'Auto-category: <strong>' + esc(r.category) + '</strong> · ' +
      Math.round(r.confidence * 100) + '% confidence' + esc(why);
  });

  $('expense-list').addEventListener('click', function (ev) {
    var id = ev.target.getAttribute('data-delete');
    if (!id) return;
    expenses = expenses.filter(function (e) { return e.id !== id; });
    save(); render();
  });

  $('load-sample').addEventListener('click', function () {
    var m = currentMonth();
    var sample = [
      [649, 'Swiggy dinner with friends', '03'], [1200, 'Weekly groceries at supermarket', '05'],
      [280, 'Uber ride to office', '06'], [1500, 'Petrol for bike', '08'],
      [2499, 'Amazon headphones', '09'], [1800, 'Electricity bill', '10'],
      [12000, 'House rent', '01'], [499, 'Mobile recharge', '11'],
      [649, 'Netflix subscription', '12'], [800, 'Movie tickets on BookMyShow', '14'],
      [650, 'Pharmacy medicine', '15'], [1500, 'Gym membership', '16'],
      [999, 'Udemy course on machine learning', '18'], [350, 'Coffee at cafe', '19'],
      [420, 'Metro card travel', '20'], [300, 'Random misc payment', '21']
    ];
    sample.forEach(function (s) { addExpense(s[0], s[1], m + '-' + s[2]); });
    render();
  });

  $('clear-all').addEventListener('click', function () {
    if (!expenses.length || confirm('Delete all expenses?')) {
      expenses = []; save(); render();
    }
  });

  $('save-budget').addEventListener('click', function () {
    budget = Math.max(0, parseFloat($('budget').value) || 0);
    localStorage.setItem(LS_BUDGET, String(budget));
    render();
  });
  $('month-filter').addEventListener('change', render);

  /* ---------- charts (vanilla canvas) ---------- */
  function drawBarChart(byCategory) {
    var canvas = $('bar-chart'), ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var cats = C.CATEGORIES.filter(function (c) { return byCategory[c] > 0; });
    if (!cats.length) { emptyChart(ctx, canvas); return; }
    var max = Math.max.apply(null, cats.map(function (c) { return byCategory[c]; }));
    var slot = canvas.width / cats.length, barW = Math.min(56, slot * 0.6);
    var base = canvas.height - 34, top = 26;
    ctx.strokeStyle = '#475569'; ctx.beginPath();
    ctx.moveTo(8, base); ctx.lineTo(canvas.width - 8, base); ctx.stroke();
    cats.forEach(function (cat, i) {
      var h = (byCategory[cat] / max) * (base - top);
      var x = i * slot + (slot - barW) / 2;
      ctx.fillStyle = COLORS[cat];
      ctx.fillRect(x, base - h, barW, h);
      ctx.fillStyle = '#e2e8f0'; ctx.font = '12px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(inr(byCategory[cat]), x + barW / 2, base - h - 6);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(cat, x + barW / 2, base + 18);
    });
  }

  function drawDonut(byCategory, total) {
    var canvas = $('donut-chart'), ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!total) { emptyChart(ctx, canvas); return; }
    var cx = canvas.width / 2, cy = canvas.height / 2, r = 105, angle = -Math.PI / 2;
    C.CATEGORIES.forEach(function (cat) {
      if (!byCategory[cat]) return;
      var sweep = (byCategory[cat] / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, angle, angle + sweep);
      ctx.closePath();
      ctx.fillStyle = COLORS[cat];
      ctx.fill();
      angle += sweep;
    });
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = '#1e293b'; ctx.fill();
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(inr(total), cx, cy + 6);
  }

  function emptyChart(ctx, canvas) {
    ctx.fillStyle = '#94a3b8'; ctx.font = '14px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('No data for this month', canvas.width / 2, canvas.height / 2);
  }

  /* ---------- render ---------- */
  function render() {
    var month = currentMonth();
    var summary = C.summariseMonth(expenses, month);
    $('stat-total').textContent = inr(summary.total);
    $('stat-count').textContent = summary.count;
    $('stat-top').textContent = summary.topCategory || '—';
    $('stat-avg').textContent = summary.count ? inr(summary.total / summary.count) : '₹0';

    // Budget alert
    var fill = $('budget-fill'), alert = $('budget-alert');
    fill.className = ''; alert.className = 'prediction';
    if (budget > 0) {
      var pct = (summary.total / budget) * 100;
      fill.style.width = Math.min(100, pct) + '%';
      if (pct >= 100) {
        fill.className = 'over'; alert.className = 'prediction over';
        alert.textContent = '⚠️ Budget exceeded: ' + inr(summary.total) + ' of ' + inr(budget) +
          ' (' + Math.round(pct) + '%) spent this month.';
      } else if (pct >= 80) {
        fill.className = 'warn'; alert.className = 'prediction warn';
        alert.textContent = '⚠️ ' + Math.round(pct) + '% of your ' + inr(budget) +
          ' budget used — ' + inr(budget - summary.total) + ' left.';
      } else {
        alert.textContent = Math.round(pct) + '% of your ' + inr(budget) + ' budget used — ' +
          inr(budget - summary.total) + ' left.';
      }
    } else {
      fill.style.width = '0';
      alert.textContent = 'Set a monthly budget to get overspending alerts.';
    }

    drawBarChart(summary.byCategory);
    drawDonut(summary.byCategory, summary.total);
    $('legend').innerHTML = C.CATEGORIES
      .filter(function (c) { return summary.byCategory[c] > 0; })
      .map(function (c) {
        var pct = summary.total ? Math.round((summary.byCategory[c] / summary.total) * 100) : 0;
        return '<li><span class="swatch" style="background:' + COLORS[c] + '"></span>' +
          esc(c) + ' · ' + inr(summary.byCategory[c]) + ' (' + pct + '%)</li>';
      }).join('');

    var rows = expenses
      .filter(function (e) { return String(e.date).slice(0, 7) === month; })
      .sort(function (a, b) { return b.date.localeCompare(a.date); });
    $('empty-state').style.display = rows.length ? 'none' : 'block';
    $('expense-list').innerHTML = rows.map(function (e) {
      return '<li><div class="desc">' + esc(e.description) +
        '<span class="meta">' + esc(e.date) + ' · ' +
        Math.round((e.confidence || 0) * 100) + '% confidence</span></div>' +
        '<span class="badge" style="background:' + (COLORS[e.category] || COLORS.other) + '">' +
        esc(e.category) + '</span><span class="amt">' + inr(e.amount) + '</span>' +
        '<button class="del" data-delete="' + esc(e.id) + '" title="Delete" aria-label="Delete">×</button></li>';
    }).join('');
  }

  /* ---------- init ---------- */
  $('date').value = new Date().toISOString().slice(0, 10);
  $('month-filter').value = new Date().toISOString().slice(0, 7);
  if (budget > 0) $('budget').value = budget;
  render();
})();
