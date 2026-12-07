// Personalised recommendations: each finding maps to a tip (text lives in i18n under
// "tips.<id>"). Tips are ranked by priority (lower number = more important).

const RULES = {
  common_password: { tip: 'avoid_common', priority: 1 },
  phone: { tip: 'no_personal_info', priority: 2 },
  too_short: { tip: 'length_15', priority: 3 },
  common_password_part: { tip: 'avoid_common_parts', priority: 4 },
  name: { tip: 'no_personal_info', priority: 5 },
  date: { tip: 'no_dates', priority: 6 },
  year: { tip: 'no_dates', priority: 7 },
  local_word: { tip: 'avoid_local_words', priority: 8 },
  wrong_layout: { tip: 'layout_trick', priority: 9 },
  keyboard_walk: { tip: 'no_keyboard_walks', priority: 10 },
  sequence: { tip: 'no_sequences', priority: 11 },
  repeat: { tip: 'no_repeats', priority: 12 },
  dictionary_word: { tip: 'passphrase', priority: 13 },
  arabic_word: { tip: 'passphrase', priority: 13 },
  short: { tip: 'length_15', priority: 14 },
  one_char_type: { tip: 'mix_or_lengthen', priority: 15 },
  predictable_ending: { tip: 'unpredictable_additions', priority: 16 },
  capital_start: { tip: 'unpredictable_additions', priority: 17 },
  below_15: { tip: 'length_15', priority: 18 },
};

// Habits shown in every report, whatever the password.
export const HABITS = Object.freeze(['password_manager', 'unique_per_site', 'enable_mfa']);

/**
 * Recommendations for a list of findings.
 * Returns [{ id, priority, findingTypes: [...] }] without duplicates, most important first.
 */
export function recommendationsFor(findings, { leetUsed = false, score = null } = {}) {
  if (score === 4) return [{ id: 'keep_it_up', priority: 99, findingTypes: [] }];
  const byTip = new Map();
  for (const f of findings) {
    const rule = RULES[f.type];
    if (!rule) continue;
    const existing = byTip.get(rule.tip);
    if (existing) {
      existing.priority = Math.min(existing.priority, rule.priority);
      if (!existing.findingTypes.includes(f.type)) existing.findingTypes.push(f.type);
    } else {
      byTip.set(rule.tip, { id: rule.tip, priority: rule.priority, findingTypes: [f.type] });
    }
  }
  if (leetUsed) byTip.set('leet_not_enough', { id: 'leet_not_enough', priority: 9.5, findingTypes: ['l33t'] });
  if (!byTip.size) byTip.set('keep_it_up', { id: 'keep_it_up', priority: 99, findingTypes: [] });
  return [...byTip.values()].sort((a, b) => a.priority - b.priority);
}
