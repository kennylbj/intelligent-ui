import type { Hints, Words } from './words.js';

export const en: Words = {
  yes: 'Yes',
  no: 'No',
  // 45 kg, but 45% and 45\u00b0.
  gap: (unit) => (/^\p{L}/u.test(unit) ? ' ' : ''),
  others: 'Other',
  cut: (shown, all) => `Showing the first ${shown} of ${all}`,
  noChart: 'The chart could not be loaded. Please refresh the page.',
  charts: 'EN',
};

export const enHints: Hints = {
  codes:
    /\b(ids?|phone|tel|zip|postcode)\b|\b(code|number|no\.?)$|#$|^((birth|start|end|base|target|model|fiscal) )?year$/i,
  ordered:
    /^(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sept?(ember)?|oct(ober)?|nov(ember)?|dec(ember)?|mon(day)?|tue(s(day)?)?|wed(nesday)?|thu(rs(day)?)?|fri(day)?|sat(urday)?|sun(day)?|spring|summer|autumn|fall|winter|morning|noon|afternoon|evening|night|first|second|third|fourth)\b/i,
};
