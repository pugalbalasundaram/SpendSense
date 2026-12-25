/**
 * SpendSense categorizer — pure, dependency-free rule engine.
 * Works in the browser (window.SpendSenseCategorizer) and in Node
 * (module.exports), so the exact same logic is unit-testable.
 *
 * Approach: weighted keyword/phrase matching per category. Strong,
 * unambiguous phrases (e.g. "electricity bill") weigh more than generic
 * words (e.g. "bill"). Confidence is derived from how much of the total
 * matched weight belongs to the winning category, scaled by match strength.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SpendSenseCategorizer = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CATEGORIES = [
    'food', 'transport', 'shopping', 'bills',
    'entertainment', 'health', 'education', 'other'
  ];

  // [phrase, weight] — phrases are matched on word boundaries, longest first.
  var RULES = {
    food: [
      ['swiggy', 3], ['zomato', 3], ['restaurant', 3], ['groceries', 3],
      ['grocery', 3], ['supermarket', 2], ['pizza', 3], ['burger', 3],
      ['biryani', 3], ['coffee', 2], ['cafe', 2], ['lunch', 2], ['dinner', 2],
      ['breakfast', 2], ['snacks', 2], ['bakery', 2], ['food', 2],
      ['milk', 1], ['vegetables', 2], ['fruits', 1], ['tea', 1], ['juice', 2]
    ],
    transport: [
      ['uber', 3], ['ola', 3], ['rapido', 3], ['metro', 3], ['petrol', 3],
      ['diesel', 3], ['fuel', 3], ['bus ticket', 3], ['train ticket', 3],
      ['flight', 3], ['cab', 2], ['taxi', 3], ['auto rickshaw', 3],
      ['parking', 2], ['toll', 2], ['bus', 1], ['train', 1], ['travel', 1]
    ],
    shopping: [
      ['amazon', 3], ['flipkart', 3], ['myntra', 3], ['clothes', 3],
      ['shoes', 3], ['shirt', 2], ['dress', 2], ['shopping', 3],
      ['electronics', 2], ['headphones', 3], ['laptop', 2], ['phone case', 3],
      ['watch', 1], ['gift', 2], ['mall', 2], ['order', 1]
    ],
    bills: [
      ['electricity bill', 4], ['water bill', 4], ['internet bill', 4],
      ['broadband', 3], ['rent', 3], ['recharge', 3], ['mobile bill', 4],
      ['phone bill', 4], ['gas bill', 4], ['emi', 3], ['insurance premium', 4],
      ['subscription', 2], ['utility', 3], ['bill', 2], ['wifi', 2]
    ],
    entertainment: [
      ['netflix', 3], ['spotify', 3], ['movie', 3], ['cinema', 3],
      ['concert', 3], ['game', 2], ['gaming', 3], ['steam', 3],
      ['youtube premium', 4], ['hotstar', 3], ['prime video', 4],
      ['bookmyshow', 4], ['party', 2], ['bowling', 3]
    ],
    health: [
      ['pharmacy', 3], ['medicine', 3], ['doctor', 3], ['hospital', 3],
      ['clinic', 3], ['dentist', 3], ['gym', 3], ['vitamins', 2],
      ['health checkup', 4], ['lab test', 3], ['medical', 2], ['yoga', 2]
    ],
    education: [
      ['udemy', 4], ['coursera', 4], ['course', 3], ['tuition', 3],
      ['textbook', 3], ['books', 2], ['exam fee', 4], ['college fee', 4],
      ['school fee', 4], ['workshop', 2], ['certification', 3], ['kindle', 2]
    ]
  };

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // Pre-compile matchers once.
  var MATCHERS = {};
  Object.keys(RULES).forEach(function (cat) {
    MATCHERS[cat] = RULES[cat].map(function (rule) {
      return {
        phrase: rule[0],
        weight: rule[1],
        re: new RegExp('\\b' + escapeRegExp(rule[0]) + '\\b', 'i')
      };
    });
  });

  /**
   * categorize(description) -> { category, confidence, matched, scores }
   * confidence is 0..1. No match => { category: 'other', confidence: 0.25 }.
   */
  function categorize(description) {
    var text = String(description == null ? '' : description).trim().toLowerCase();
    var scores = {};
    var matched = [];
    CATEGORIES.forEach(function (c) { scores[c] = 0; });

    if (!text) {
      return { category: 'other', confidence: 0, matched: matched, scores: scores };
    }

    Object.keys(MATCHERS).forEach(function (cat) {
      MATCHERS[cat].forEach(function (m) {
        if (m.re.test(text)) {
          scores[cat] += m.weight;
          matched.push({ category: cat, phrase: m.phrase, weight: m.weight });
        }
      });
    });

    var total = 0, best = 'other', bestScore = 0;
    CATEGORIES.forEach(function (c) {
      total += scores[c];
      if (scores[c] > bestScore) { bestScore = scores[c]; best = c; }
    });

    if (bestScore === 0) {
      return { category: 'other', confidence: 0.25, matched: matched, scores: scores };
    }

    // Share of total weight won by the leader, tempered by absolute strength:
    // a single weak keyword (weight 1) should not read as certainty.
    var share = bestScore / total;
    var strength = Math.min(1, bestScore / 4);
    var confidence = Math.round((0.35 + 0.65 * share * (0.5 + 0.5 * strength)) * 100) / 100;
    confidence = Math.min(0.99, confidence);

    return { category: best, confidence: confidence, matched: matched, scores: scores };
  }

  /** Summarise a list of {amount, category, date} for one YYYY-MM month. */
  function summariseMonth(expenses, month) {
    var byCategory = {};
    CATEGORIES.forEach(function (c) { byCategory[c] = 0; });
    var total = 0, count = 0;
    (expenses || []).forEach(function (e) {
      if (month && String(e.date || '').slice(0, 7) !== month) return;
      var amt = Number(e.amount) || 0;
      var cat = CATEGORIES.indexOf(e.category) >= 0 ? e.category : 'other';
      byCategory[cat] += amt;
      total += amt;
      count += 1;
    });
    var top = null;
    CATEGORIES.forEach(function (c) {
      if (byCategory[c] > 0 && (!top || byCategory[c] > byCategory[top])) top = c;
    });
    return { month: month || null, total: total, count: count, byCategory: byCategory, topCategory: top };
  }

  return { CATEGORIES: CATEGORIES, RULES: RULES, categorize: categorize, summariseMonth: summariseMonth };
});
