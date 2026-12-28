import type { Words } from './words.js';

export const en: Words = {
  yes: 'Yes',
  no: 'No',
  colon: ': ',
  // 45 kg, but 45% and 45\u00b0.
  gap: (unit) => (/^\p{L}/u.test(unit) ? ' ' : ''),
  others: 'Other',
  cut: (shown, all) => `Showing the first ${shown} of ${all}`,
  noChart: 'The chart could not be loaded. Please refresh the page.',
  charts: 'EN',
};
