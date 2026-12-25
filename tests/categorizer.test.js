'use strict';
/* Run: node tests/categorizer.test.js   (no dependencies) */
const assert = require('node:assert');
const { categorize, summariseMonth, CATEGORIES } = require('../js/categorizer.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log('  ok - ' + name);
}

check('exposes all 8 categories', () => {
  assert.deepStrictEqual(CATEGORIES,
    ['food', 'transport', 'shopping', 'bills', 'entertainment', 'health', 'education', 'other']);
});

const cases = [
  ['Swiggy dinner order', 'food'],
  ['Weekly groceries at supermarket', 'food'],
  ['Uber ride to office', 'transport'],
  ['Petrol for bike', 'transport'],
  ['Amazon headphones', 'shopping'],
  ['New shoes from Myntra', 'shopping'],
  ['Electricity bill for June', 'bills'],
  ['House rent', 'bills'],
  ['Mobile recharge', 'bills'],
  ['Netflix subscription', 'entertainment'], // netflix(3) beats subscription(2)
  ['Movie tickets on BookMyShow', 'entertainment'],
  ['Pharmacy medicine', 'health'],
  ['Gym membership', 'health'],
  ['Udemy course on machine learning', 'education'],
  ['College fee payment', 'education'],
  ['Random misc payment', 'other'],
  ['', 'other'],
];
cases.forEach(([desc, expected]) => {
  check(`"${desc}" -> ${expected}`, () => {
    assert.strictEqual(categorize(desc).category, expected);
  });
});

check('confidence is in (0, 1] and strong matches beat weak ones', () => {
  const strong = categorize('electricity bill');
  const weak = categorize('tea');
  assert.ok(strong.confidence > weak.confidence, `${strong.confidence} > ${weak.confidence}`);
  assert.ok(strong.confidence <= 0.99 && weak.confidence > 0);
});

check('unknown text falls back to other with low confidence', () => {
  const r = categorize('xyzzy plover');
  assert.strictEqual(r.category, 'other');
  assert.ok(r.confidence <= 0.3);
  assert.deepStrictEqual(r.matched, []);
});

check('matched phrases are reported for explainability', () => {
  const r = categorize('Uber cab to airport');
  assert.ok(r.matched.some((m) => m.phrase === 'uber'));
});

check('word boundaries: "steam" does not fire inside other words, "tea" not in "team"', () => {
  assert.strictEqual(categorize('team lunch').category, 'food'); // lunch, not tea
  assert.strictEqual(categorize('steamed momos').category, 'other');
});

check('summariseMonth totals only the requested month', () => {
  const expenses = [
    { amount: 500, category: 'food', date: '2026-06-03' },
    { amount: 300, category: 'transport', date: '2026-06-10' },
    { amount: 999, category: 'food', date: '2026-05-31' },
    { amount: 100, category: 'bogus', date: '2026-06-15' },
  ];
  const s = summariseMonth(expenses, '2026-06');
  assert.strictEqual(s.total, 900);
  assert.strictEqual(s.count, 3);
  assert.strictEqual(s.byCategory.food, 500);
  assert.strictEqual(s.byCategory.other, 100);
  assert.strictEqual(s.topCategory, 'food');
});

console.log(`\nAll ${passed} tests passed.`);
